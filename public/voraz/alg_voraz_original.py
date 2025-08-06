import mysql.connector
import json
import sys
from geopy.distance import geodesic
from itertools import combinations

# Conectar a la base de datos
def connect_db():
    return mysql.connector.connect(
        host="localhost",
        user="admin",
        password="admin",
        database="my_db"
    )

# Obtener datos necesarios de la base de datos
def fetch_data(db, user_id, product_ids):
    cursor = db.cursor(dictionary=True)
    
    # Obtener preferencia del usuario
    cursor.execute("SELECT preferencia FROM usuario WHERE id = %s", (user_id,))
    #user_pref = cursor.fetchone()['preferencia']
    user_pref_row = cursor.fetchone()

    if user_pref_row is None:
        print(f"Error: No se encontró preferencia para el usuario con id {user_id}")
        sys.exit(1)

    user_pref = user_pref_row['preferencia']
    
    # Obtener precios de productos en los supermercados
    cursor.execute("""
        SELECT ps.producto, ps.supermercado, ps.precio, p.nombre, p.marca, p.cantidad, p.unidad_medida
        FROM producto_supermercado ps
        JOIN producto p ON ps.producto = p.id
        WHERE ps.producto IN (%s)
    """ % ','.join(['%s'] * len(product_ids)), product_ids)
    prices = cursor.fetchall()
    
    # Obtener ubicaciones de supermercados
    cursor.execute("SELECT id, nombre, ST_AsWKT(coordenadas) FROM supermercado")
    supermarkets = cursor.fetchall()
    
    return user_pref, prices, supermarkets

# Organizar datos en estructuras utilizables
def organize_data(product_list, prices, supermarkets):
    product_map = {p['id']: p for p in product_list}
    supermarket_map = {s['id']: s for s in supermarkets}
    
    price_map = {}
    for price in prices:
        if price['supermercado'] not in price_map:
            price_map[price['supermercado']] = []
        price_map[price['supermercado']].append({
            'id': price['producto'],
            'name': price['nombre'],
            'units': product_map[price['producto']]['unidades'],
            'price': price['precio']
        })
    
    return price_map, supermarket_map

# Calcular distancia entre ubicaciones
def calculate_distances1(supermarket_map, user_location):
    distances = {}
    user_coords = (user_location['lat'], user_location['lon'])
    
    #for sup_id, sup in supermarket_map.items():
        #sup_coords = tuple(map(float, sup['ST_AsWKT(coordenadas)'].split(',')))
        #distances[sup_id] = geodesic(user_coords, sup_coords).kilometers
    
    for sup_id, sup in supermarket_map.items():
        # Asegúrate de que 'ST_AsWKT(coordenadas)' esté presente en el diccionario sup
        if 'ST_AsWKT(coordenadas)' in sup and sup['ST_AsWKT(coordenadas)']:
            try:
                # Extraer las coordenadas del formato 'POINT(lat lon)'
                coords_str = sup['ST_AsWKT(coordenadas)'].strip('POINT()')
                sup_coords = tuple(map(float, coords_str.split()))
                distances[sup_id] = geodesic(user_coords, sup_coords).kilometers
            except ValueError as e:
                print(f"Error al convertir coordenadas para supermercado {sup_id}: {e}")
                # Manejar el error, por ejemplo, omitir este supermercado
        else:
            print(f"Falta 'ST_AsWKT(coordenadas)' para supermercado {sup_id}")
            # Manejar el caso de datos faltantes, por ejemplo, omitir este supermercado
    
    return distances

# Calcular coste total y distancia para una combinación de supermercados
def calculate_cost_and_distance1(combo, price_map, distances):
    total_cost = 0
    total_distance = 0
    visited_supermarkets = set()
    
    for sup_id in combo:
        if sup_id in price_map:
            total_cost += sum(item['price'] * item['units'] for item in price_map[sup_id])
            if sup_id not in visited_supermarkets:
                total_distance += distances[sup_id]
                visited_supermarkets.add(sup_id)
    
    if visited_supermarkets:
        total_distance += distances[combo[0]]
    
    return total_cost, total_distance


def calculate_distances(supermarket_map, user_location):
    distances = {}
    user_coords = (user_location['lat'], user_location['lon'])
    
    for sup_id, sup in supermarket_map.items():
        if 'ST_AsWKT(coordenadas)' in sup and sup['ST_AsWKT(coordenadas)']:
            try:
                # Extraer las coordenadas del formato 'POINT(lat lon)'
                coords_str = sup['ST_AsWKT(coordenadas)'].strip('POINT()')
                coords = tuple(map(float, coords_str.split()))
                distances[sup_id] = coords
            except ValueError as e:
                print(f"Error al convertir coordenadas para supermercado {sup_id}: {e}")
        else:
            print(f"Falta 'ST_AsWKT(coordenadas)' para supermercado {sup_id}")
    
    return distances

def calculate_cost_and_distance(combo, price_map, distances):
    total_cost = 0
    total_distance = 0
    visited_supermarkets = set()
    previous_supermarket_coords = None

    for sup_id in combo:
        if sup_id in price_map:
            total_cost += sum(item['price'] * item['units'] for item in price_map[sup_id])
            if sup_id not in visited_supermarkets:
                if not visited_supermarkets:
                    # Distancia desde la ubicación del usuario al primer supermercado
                    total_distance += geodesic(distances[sup_id], distances[sup_id]).kilometers
                else:
                    # Distancia entre supermercados
                    total_distance += geodesic(previous_supermarket_coords, distances[sup_id]).kilometers
                visited_supermarkets.add(sup_id)
                previous_supermarket_coords = distances[sup_id]

    # Añadir distancia de vuelta a la ubicación del usuario desde el último supermercado visitado
    if visited_supermarkets:
        total_distance += geodesic(previous_supermarket_coords, distances[combo[0]]).kilometers
    
    return total_cost, total_distance

# Optimización voraz basada en preferencia del usuario
def optimize_shopping(user_pref, price_map, distances):
    min_score = float('inf')
    best_combo = None
    best_cost = 0
    best_distance = 0
    
    all_supermarkets = list(price_map.keys())
    all_products = set(item['id'] for sublist in price_map.values() for item in sublist)
    
    # Generar todas las combinaciones posibles de supermercados
    for r in range(1, len(all_supermarkets) + 1):
        for combo in combinations(all_supermarkets, r):
            covered_products = set()
            for sup_id in combo:
                if sup_id in price_map:
                    covered_products.update(item['id'] for item in price_map[sup_id])
                    
            # Verificar si todos los productos están cubiertos
            if all_products <= covered_products:
                cost, distance = calculate_cost_and_distance(combo, price_map, distances)
                    
                score = cost * (1 - user_pref / 10) + distance * (user_pref / 10)
            
                if score < min_score:
                    min_score = score
                    best_combo = combo
                    best_cost = cost
                    best_distance = distance
    
    return best_combo, best_cost, best_distance

# Formatear resultado en JSON
def format_output(best_combo, price_map, supermarket_map):
    result = {}
    for sup_id in best_combo:
        sup_name = supermarket_map[sup_id]['nombre']
        result[sup_name] = price_map[sup_id]
    
    return result

# Función principal
def greedy_algorithm(user_id, product_list, user_location):
    db = connect_db()
    
    try:
        product_ids = tuple(p['id'] for p in product_list)
        user_pref, prices, supermarkets = fetch_data(db, user_id, product_ids)
        
        price_map, supermarket_map = organize_data(product_list, prices, supermarkets)
        distances = calculate_distances(supermarket_map, user_location)
        
        best_combo, best_cost, best_distance = optimize_shopping(user_pref, price_map, distances)
        result = format_output(best_combo, price_map, supermarket_map)
        
        return result, best_cost, best_distance
    finally:
        db.close()

if __name__ == "__main__":
    user_id = sys.argv[1]
    user_location = json.loads(sys.argv[2])  # Convertir a diccionario desde JSON
    product_list_json = sys.argv[3]
    supermercados_cercanos = json.loads(sys.argv[4])

    # Deserializar product_list_json a una lista de diccionarios
    product_list = json.loads(product_list_json)
    
    result, total_cost, total_distance = greedy_algorithm(user_id, product_list, user_location)

    output = {
        "result": result,
        "total_cost": total_cost,
        "total_distance": total_distance
    }

    result_json = json.dumps(output, ensure_ascii=False, indent=4)
    print(result_json)