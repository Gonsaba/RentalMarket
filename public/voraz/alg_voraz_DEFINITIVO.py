import mysql.connector
import json
import sys
from geopy.distance import geodesic
from itertools import combinations

def calcular_distancia(coord1, coord2):
    return geodesic(coord1, coord2).kilometers

def EsFactible(supermercado, user_coords, radio_max):
    supermercado_coords = (supermercado['lat'], supermercado['lon'])
    distancia = calcular_distancia(supermercado_coords, (user_coords['lat'], user_coords['lon']))
    #print(f"Distancia a {supermercado['name']}: {distancia} km", file=sys.stderr)
    return distancia <= radio_max

def EsSolucion(Solucion, Conjunto_Entrada_Prods):
    # Obtener los IDs de los productos que ya tienen un supermercado asociado en la solución
    productos_con_solucion = {item['producto_id'] for item in Solucion}
    
    # Obtener los IDs de todos los productos en Conjunto_Entrada_Prods
    productos_entrada = set(Conjunto_Entrada_Prods.keys())

    es_solucion = productos_entrada == productos_con_solucion
    #print(f"EsSolucion: {es_solucion}", file=sys.stderr)
    # Comprobar si todos los productos de entrada tienen un supermercado asociado
    return es_solucion

def eliminarSupsNoDisponibles(supermercados_prod, Conjunto_Sups):
    supermercados_disponibles = {int(s['id']) for s in Conjunto_Sups}
    resultado = {int(sup_id): info for sup_id, info in supermercados_prod.items() if int(sup_id) in supermercados_disponibles}
    #print(f"Supermercados disponibles después de eliminar los no disponibles: {resultado}", file=sys.stderr)
    return resultado

def Seleccionar_Mejor_Supermercado(supermercados_prod, Conjunto_Sups, User_Pref):
    supermercados_disponibles = eliminarSupsNoDisponibles(supermercados_prod, Conjunto_Sups)
    
    mejor_supermercado = None
    mejor_puntuacion = float('inf')
    
    for sup_id, info in supermercados_disponibles.items():
        supermercado = next(s for s in Conjunto_Sups if s['id'] == int(sup_id))
        puntuacion = info['precio'] * (1 - User_Pref / 10) + supermercado['distance'] * (User_Pref / 10)
        #print(f"Supermercado {supermercado['name']} con puntuación {puntuacion}", file=sys.stderr)
        
        if puntuacion < mejor_puntuacion:
            mejor_puntuacion = puntuacion
            mejor_supermercado = sup_id
    
    #print(f"Mejor supermercado seleccionado: {mejor_supermercado}", file=sys.stderr)
    return mejor_supermercado

def Algoritmo_Voraz(Conjunto_Entrada_Prods, Conjunto_Entrada_Sups, User_Coords, User_Pref, Radio_Max):
    Conjunto_Prods = Conjunto_Entrada_Prods.copy()
    Solucion = []
    sol_encontrada = False
    costo_total = 0.0

    #print("Iniciando Algoritmo Voraz", file=sys.stderr)

    #Recorre productos de la lista
    while Conjunto_Prods and not sol_encontrada:
        sup_encontrado = False

        #Selecciona el primer producto del conjunto + su informacion
        prod_id, prod_info = next(iter(Conjunto_Prods.items()))

        #Selecciona los supermercados con disponibilidad del producto
        supermercados_prod = prod_info['supermercados']

        #print(f"Procesando producto {prod_info['nombre']}", file=sys.stderr)

        #Elimina el producto seleccionado del conjunto
        del Conjunto_Prods[prod_id]
            
        #Recorre supermercados del producto seleccionado
        while supermercados_prod and not sup_encontrado:
            #Selecciona el mejor supermercado candidato
            mejor_supermercado_id = Seleccionar_Mejor_Supermercado(supermercados_prod, Conjunto_Entrada_Sups, User_Pref)
                
            if mejor_supermercado_id is None:
                #print(f"No se encontró un supermercado factible para el producto {prod_info['nombre']}", file=sys.stderr)
                break
                
            #Encuentra la información asociada al id del supermercado seleccionado
            mejor_supermercado = next(s for s in Conjunto_Entrada_Sups if s['id'] == mejor_supermercado_id)
                
            #Comprobar si el supermercado seleccionado es factible para la solución
            if EsFactible(mejor_supermercado, User_Coords, Radio_Max):
                sup_encontrado = True

                #print(f"Mejor supermercado ID: {mejor_supermercado_id}", file=sys.stderr)
                #print(f"Costo total = {costo_total} + {supermercados_prod[int(mejor_supermercado_id)]['precio']} * {prod_info['unidades']}", file=sys.stderr)
                
                precio = float(supermercados_prod[int(mejor_supermercado_id)]['precio'])
                unidades = int(prod_info['unidades'])
                #print(f"Costo total = {costo_total} + {precio} * {unidades}", file=sys.stderr)
                costo_total += precio * unidades
                
                #costo_total += supermercados_prod[int(mejor_supermercado_id)]['precio'] * prod_info['unidades']

                #Añade la pareja producto-supermercado a la solución
                Solucion.append({
                    'producto_id': prod_id,
                    'nombre': prod_info['nombre'],
                    'precio': supermercados_prod[mejor_supermercado_id]['precio'],
                    'unidades': int(prod_info['unidades']),
                    'supermercado_id': mejor_supermercado_id,
                    'supermercado': mejor_supermercado['name'],
                    'lat': mejor_supermercado['lat'],
                    'lon': mejor_supermercado['lon']
                })

                #print(f"Producto {prod_info['nombre']} asignado a {mejor_supermercado['name']}", file=sys.stderr)

                #Comprobar si hemos alcanzado la solución completa
                if(EsSolucion(Solucion, Conjunto_Entrada_Prods)):
                    sol_encontrada = True

            #Elimina el supermercado seleccionado del conjunto de candidatos
            del supermercados_prod[mejor_supermercado_id]
            #print("Se ha eliminado el supermercado con ID: ", mejor_supermercado_id, file=sys.stderr)
        

        #if not supermercados_prod:
            #del Conjunto_Prods[prod_id]

    #print("Finalizando Algoritmo Voraz", file=sys.stderr)
    return Solucion, costo_total

if __name__ == "__main__":
    # Parámetros de entrada
    User_Pref = json.loads(sys.argv[1])
    User_Coords = json.loads(sys.argv[2]) 
    Conjunto_Entrada_Prods = json.loads(sys.argv[3])
    Conjunto_Entrada_Sups = json.loads(sys.argv[4])
    Radio_Max = json.loads(sys.argv[5])

    # Convertir los IDs de productos y los IDs de supermercados de string a int
    nuevos_conjunto_entrada_prods = {}
    for producto_id, producto_info in Conjunto_Entrada_Prods.items():
        # Convertir el ID del producto a entero
        producto_id_int = int(producto_id)
        
        # Convertir los IDs de supermercados a enteros
        supermercados = producto_info['supermercados']
        nuevos_supermercados = {int(id_supermercado): datos for id_supermercado, datos in supermercados.items()}
        
        # Guardar el producto con ID convertido y supermercados modificados
        nuevos_conjunto_entrada_prods[producto_id_int] = {
            'nombre': producto_info['nombre'],
            'marca': producto_info['marca'],
            'cantidad': producto_info['cantidad'],
            'unidad_medida': producto_info['unidad_medida'],
            'unidades': producto_info['unidades'],
            'supermercados': nuevos_supermercados
        }

    # Ejecutar el algoritmo voraz
    Solucion, costo_total = Algoritmo_Voraz(nuevos_conjunto_entrada_prods, Conjunto_Entrada_Sups, User_Coords, User_Pref, Radio_Max)

    output = {
        "solucion": Solucion,
        "costo_total": costo_total,
    }

    result_json = json.dumps(output, ensure_ascii=False, indent=4)
    print(result_json)