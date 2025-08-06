import mysql.connector
import json
import sys
from geopy.distance import geodesic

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
    
    return user_pref, prices

# Organizar datos en estructuras utilizables
def organize_data(product_list, prices, supermercados_cercanos):
    product_map = {p['id']: p for p in product_list}

    # Crear un mapa de supermercados utilizando los datos de "supermercados_cercanos"
    supermarket_map = {s['name']: s for s in supermercados_cercanos}
    
    price_map = {}
    for price in prices:
        supermarket_name = price['supermercado']
        if supermarket_name in supermarket_map:
            if supermarket_name not in price_map:
                price_map[supermarket_name] = []
            price_map[supermarket_name].append({
                'id': price['producto'],
                'name': price['nombre'],
                'units': product_map[price['producto']]['unidades'],
                'price': price['precio']
            })
    
    return price_map, supermarket_map

# Calcular la distancia entre la ubicación del usuario y cada supermercado
def calculate_distances(supermarket_map, user_location):
    distances = {}
    user_coords = (user_location['lat'], user_location['lon'])
    
    for sup_name, sup in supermarket_map.items():
        coords = (sup['lat'], sup['lon'])
        distances[sup_name] = geodesic(user_coords, coords).kilometers
    
    return distances

# Algoritmo voraz para seleccionar el supermercado óptimo para cada producto
def optimize_shopping(user_pref, price_map, distances):
    selected_supermarkets = {}
    total_cost = 0
    total_distance = 0
    products_to_supermarkets = {}

    # Seleccionar el mejor supermercado para cada producto
    for sup_name, items in price_map.items():
        for item in items:
            product_id = item['id']
            item_cost = item['price'] * item['units']
            item_distance = distances[sup_name]
            item_score = item_cost * (1 - user_pref / 10) + item_distance * (user_pref / 10)

            # Si el producto no está en la lista o encontramos una mejor opción
            if product_id not in products_to_supermarkets or item_score < products_to_supermarkets[product_id]['score']:
                products_to_supermarkets[product_id] = {
                    'supermarket': sup_name,
                    'item': item,
                    'score': item_score
                }

    # Calcular el costo total y la distancia total
    for product_id, data in products_to_supermarkets.items():
        sup_name = data['supermarket']
        selected_supermarkets.setdefault(sup_name, []).append(data['item'])
        total_cost += data['item']['price'] * data['item']['units']
        total_distance += distances[sup_name]

    return selected_supermarkets, total_cost, total_distance

# Formatear el resultado en JSON
def format_output(selected_supermarkets, supermarket_map):
    result = {}
    for sup_name, products in selected_supermarkets.items():
        lat = supermarket_map[sup_name]['lat']
        lon = supermarket_map[sup_name]['lon']
        result[sup_name] = {
            'products': products,
            'lat': lat,
            'lon': lon
        }
    
    return result

# Función principal
def greedy_algorithm(user_id, product_list, user_location, supermercados_cercanos):
    db = connect_db()
    
    try:
        product_ids = tuple(p['id'] for p in product_list)
        user_pref, prices = fetch_data(db, user_id, product_ids)
        
        price_map, supermarket_map = organize_data(product_list, prices, supermercados_cercanos)
        distances = calculate_distances(supermarket_map, user_location)
        
        selected_supermarkets, total_cost, total_distance = optimize_shopping(user_pref, price_map, distances)
        
        result = format_output(selected_supermarkets, supermarket_map)
        return result, total_cost, total_distance
    finally:
        db.close()

if __name__ == "__main__":
    user_id = sys.argv[1]
    user_location = json.loads(sys.argv[2])  # Convertir a diccionario desde JSON
    product_list_json = sys.argv[3]
    supermercados_cercanos = json.loads(sys.argv[4])

    # Deserializar product_list_json a una lista de diccionarios
    product_list = json.loads(product_list_json)
    
    result, total_cost, total_distance = greedy_algorithm(user_id, product_list, user_location, supermercados_cercanos)

    output = {
        "result": result,
        "total_cost": total_cost,
        "total_distance": total_distance
    }

    result_json = json.dumps(output, ensure_ascii=False, indent=4)
    print(result_json)
