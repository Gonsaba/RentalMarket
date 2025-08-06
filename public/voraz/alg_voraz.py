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
    user_pref_row = cursor.fetchone()

    if user_pref_row is None:
        print(f"Error: No se encontró preferencia para el usuario con id {user_id}", file=sys.stderr)
        sys.exit(1)

    user_pref = user_pref_row['preferencia']
    
    print("Product IDs:", product_ids, file=sys.stderr)

    # Obtener precios de productos en los supermercados, junto con latitud y longitud de los supermercados
    cursor.execute("""
        SELECT 
            ps.producto, 
            ps.supermercado, 
            ps.precio, 
            p.nombre, 
            p.marca, 
            p.cantidad, 
            p.unidad_medida,
            ST_AsWKT(s.coordenadas) as coordenadas
        FROM 
            producto_supermercado ps
        JOIN 
            producto p ON ps.producto = p.id
        JOIN 
            supermercado s ON ps.supermercado = s.id
        WHERE 
            ps.producto IN (%s)
    """ % ','.join(['%s'] * len(product_ids)), product_ids)

    productos_info = cursor.fetchall()
    print("Productos Info:", productos_info, file=sys.stderr)

    productos_dict = {}

    for prod in productos_info:
        prod_id = prod['producto']
        supermercado_id = prod['supermercado']
        precio = prod['precio']
        
        # Extraer latitud y longitud de la columna WKT
        coords_str = prod['coordenadas'].strip('POINT()')
        lat, lon = map(float, coords_str.split())

        # Debugging prints
        print(f"Procesando Producto ID: {prod_id}, Supermercado ID: {supermercado_id}", file=sys.stderr)
        
        # Si el producto no está en el diccionario, añadirlo
        if prod_id not in productos_dict:
            productos_dict[prod_id] = {
                'nombre': prod['nombre'],
                'marca': prod['marca'],
                'cantidad': prod['cantidad'],
                'unidad_medida': prod['unidad_medida'],
                'supermercados': {}
            }

        # Añadir el supermercado, su precio y las coordenadas al diccionario de supermercados
        productos_dict[prod_id]['supermercados'][supermercado_id] = {
            'precio': precio,
            'lat': lat,
            'lon': lon
        }

        # Debugging: Imprimir estado actual de productos_dict
        print(f"Estado actual de productos_dict: {productos_dict}", file=sys.stderr)

    return user_pref, productos_dict

# Organizar datos en estructuras utilizables
def organize_data(product_list, productos_dict, supermercados_cercanos):
    # Crear un mapa de productos con su ID como clave
    product_map = {p['id']: p for p in product_list}

    print("ORGANIZE_DATA\n productos_dict: ", productos_dict, file=sys.stderr)
    print("product_list: ", product_list, file=sys.stderr)
    print("supermercados_cercanos: ", supermercados_cercanos, file=sys.stderr)
    
    # Crear un mapa de precios, asociando productos a los supermercados
    price_map = {}
    for price in productos_dict:
        # Obtener el ID del supermercado desde la lista 'supermercados_cercanos'
        supermarket_id = next((s['id'] for s in supermercados_cercanos if s['name'] == price['supermercado']), None)
        
        print("supermarket_id: ", supermarket_id, file=sys.stderr)

        # Si se encuentra el supermercado en 'supermercados_cercanos'
        if supermarket_id:
            if supermarket_id not in price_map:
                price_map[supermarket_id] = []
            price_map[supermarket_id].append({
                'id': price['producto'],
                'name': price['nombre'],
                'units': product_map[price['producto']]['unidades'],
                'price': price['precio']
            })
    
    return price_map

def calculate_distances(supermercados_cercanos):
    distances = {}
    
    for supermercado in supermercados_cercanos:
        distances[supermercado['id']] = supermercado['distance']
    
    print("Distancias: ", distances, file=sys.stderr)
    
    return distances

def calculate_cost_and_distance(combo, price_map, distances, user_coords, supermercados_cercanos):
    total_cost = 0
    total_distance = 0
    visited_supermarkets = set()
    previous_supermarket_coords = None

    # Transformar la lista de diccionarios en un diccionario con clave `id`
    supermercados_dict = {supermercado['id']: supermercado for supermercado in supermercados_cercanos}

    for sup_id in combo:
        if sup_id in price_map:
            total_cost += sum(item['price'] * item['units'] for item in price_map[sup_id])
            if sup_id not in visited_supermarkets:
                # Distancia entre supermercados
                sup_coords = (supermercados_dict[sup_id]['lat'], supermercados_dict[sup_id]['lon'])
                if not visited_supermarkets:
                    # Distancia desde la ubicación del usuario al primer supermercado
                    total_distance += distances[sup_id]
                else:
                    total_distance += geodesic(previous_supermarket_coords, sup_coords).kilometers
                visited_supermarkets.add(sup_id)
                previous_supermarket_coords = sup_coords

    # Añadir distancia de vuelta a la ubicación del usuario desde el último supermercado visitado
    if visited_supermarkets:
        total_distance += geodesic(previous_supermarket_coords, user_coords).kilometers
    
    return total_cost, total_distance

def optimize_shopping(user_pref, price_map, distances, user_coords):
    min_score = float('inf')
    best_combo = None
    best_cost = 0
    best_distance = 0
    max_covered_products = 0

    print("price_map: ", price_map, file=sys.stderr)
    
    all_supermarkets = list(price_map.keys())
    all_products = set(item['id'] for sublist in price_map.values() for item in sublist)

    print("all_supermarkets: ", all_supermarkets, file=sys.stderr)
    print("all_products: ", all_products, file=sys.stderr)
    
    for r in range(1, len(all_supermarkets) + 1):
        for combo in combinations(all_supermarkets, r):
            covered_products = {}
            for sup_id in combo:
                if sup_id in price_map:
                    for item in price_map[sup_id]:
                        product_id = item['id']
                        # Si el producto no está cubierto, o el supermercado actual ofrece un mejor precio, se actualiza
                        if product_id not in covered_products or item['price'] < covered_products[product_id]['price']:
                            covered_products[product_id] = {
                                'supermarket': sup_id,
                                'item': item
                            }

            # Verificar cuántos productos están cubiertos
            num_covered_products = len(covered_products)
            print("num_covered_products: ", num_covered_products, file=sys.stderr)
            if num_covered_products > max_covered_products or (num_covered_products == max_covered_products and all_products <= set(covered_products.keys())):
                cost, distance = calculate_cost_and_distance(combo, price_map, distances, user_coords, supermercados_cercanos)
                print("Cost: ", cost, file=sys.stderr)
                print("Distance: ", distance, file=sys.stderr)
                score = cost * (1 - user_pref / 10) + distance * (user_pref / 10)
            
                if score < min_score:
                    min_score = score
                    best_combo = combo
                    best_cost = cost
                    best_distance = distance
                    max_covered_products = num_covered_products

    if best_combo is None:
        print("No se ha encontrado ninguna combinación que cubra todos los productos :(", file=sys.stderr)
        return best_combo, best_cost, best_distance
    
    # Asegurar que cada producto se asocie a un solo supermercado
    best_combo_products = {sup_id: [] for sup_id in best_combo}
    for product_id, info in covered_products.items():
        best_combo_products[info['supermarket']].append(info['item'])

    return best_combo_products, best_cost, best_distance


# Formatear resultado en JSON
def format_output(best_combo, price_map, supermercados_cercanos):
    result = {}
    # Transformar la lista de diccionarios en un diccionario con clave `id`
    supermercados_dict = {supermercado['id']: supermercado for supermercado in supermercados_cercanos}

    for sup_id in best_combo:
        sup_name = supermercados_dict[sup_id]['nombre']

        # Agregar lat y lon al resultado
        result[sup_name] = {
            'products': price_map[sup_id],
            'lat': supermercados_dict[sup_id]['lat'],
            'lon': supermercados_dict[sup_id]['lon']
        }
    
    return result

# Función principal
def greedy_algorithm(user_id, product_list, user_coords, supermercados_cercanos):
    db = connect_db()
    
    try:
        product_ids = tuple(p['id'] for p in product_list)
        user_pref, productos_dict = fetch_data(db, user_id, product_ids)
        
        price_map = organize_data(product_list, productos_dict, supermercados_cercanos)
        distances = calculate_distances(supermercados_cercanos)
        
        best_combo, best_cost, best_distance = optimize_shopping(user_pref, price_map, distances, user_coords)
        
        # Maneja el caso en que no se encuentre ninguna combinacion
        if best_combo is None:
            return {}, 0, 0
        
        result = format_output(best_combo, price_map, supermercados_cercanos)
        return result, best_cost, best_distance
    finally:
        db.close()

if __name__ == "__main__":
    user_id = sys.argv[1]
    user_coords = json.loads(sys.argv[2])  # Convertir a diccionario desde JSON
    product_list_json = sys.argv[3]
    supermercados_cercanos_json = sys.argv[4] #json.loads(sys.argv[4])

    # Deserializar product_list_json a una lista de diccionarios
    product_list = json.loads(product_list_json)
    supermercados_cercanos = json.loads(supermercados_cercanos_json)

    print("PYTHON", file=sys.stderr)

    print("ID usuario: ", user_id, file=sys.stderr)
    print("Coordenadas usuario: ", user_coords, file=sys.stderr)
    print("Lista de productos: ", product_list, file=sys.stderr)
    print("Supermercados cercanos: ", supermercados_cercanos, file=sys.stderr)
    
    result, total_cost, total_distance = greedy_algorithm(user_id, product_list, user_coords, supermercados_cercanos)

    output = {
        "result": result,
        "total_cost": total_cost,
        "total_distance": total_distance
    }

    result_json = json.dumps(output, ensure_ascii=False, indent=4)
    print(result_json)
