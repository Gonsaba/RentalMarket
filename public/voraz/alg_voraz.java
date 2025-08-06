import java.sql.*;
import java.util.*;
import com.google.gson.Gson;
import org.geotools.geometry.jts.JTSFactoryFinder;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;

public class GreedyAlgorithm {

    public static void main(String[] args) {
        int userId = Integer.parseInt(args[0]);
        String productListJson = args[1];
        String userLocationJson = args[2];

        Gson gson = new Gson();
        List<Product> productList = Arrays.asList(gson.fromJson(productListJson, Product[].class));
        Coordinates userLocation = gson.fromJson(userLocationJson, Coordinates.class);

        String result = new GreedyAlgorithm().optimizeShopping(userId, productList, userLocation);
        System.out.println(result);
    }

    private Connection connectDB() throws SQLException {
        String url = "jdbc:mariadb://localhost:3306/my_db";
        String user = "admin";
        String password = "admin";
        return DriverManager.getConnection(url, user, password);
    }

    private Map<String, Object> fetchData(int userId, List<Integer> productIds) throws SQLException {
        Map<String, Object> data = new HashMap<>();
        List<Map<String, Object>> prices = new ArrayList<>();
        List<Map<String, Object>> supermarkets = new ArrayList<>();

        try (Connection conn = connectDB()) {
            try (PreparedStatement userPrefStmt = conn.prepareStatement("SELECT preferencia FROM usuario WHERE id = ?")) {
                userPrefStmt.setInt(1, userId);
                ResultSet rs = userPrefStmt.executeQuery();
                if (rs.next()) {
                    data.put("user_pref", rs.getInt("preferencia"));
                }
            }

            String productPlaceholders = String.join(",", Collections.nCopies(productIds.size(), "?"));
            try (PreparedStatement pricesStmt = conn.prepareStatement(
                    "SELECT ps.producto, ps.supermercado, ps.precio, p.nombre, p.marca, p.cantidad, p.unidad_medida " +
                    "FROM producto_supermercado ps " +
                    "JOIN producto p ON ps.producto = p.id " +
                    "WHERE ps.producto IN (" + productPlaceholders + ")")) {
                for (int i = 0; i < productIds.size(); i++) {
                    pricesStmt.setInt(i + 1, productIds.get(i));
                }
                ResultSet rs = pricesStmt.executeQuery();
                while (rs.next()) {
                    Map<String, Object> priceData = new HashMap<>();
                    priceData.put("producto", rs.getInt("producto"));
                    priceData.put("supermercado", rs.getInt("supermercado"));
                    priceData.put("precio", rs.getDouble("precio"));
                    priceData.put("nombre", rs.getString("nombre"));
                    priceData.put("marca", rs.getString("marca"));
                    priceData.put("cantidad", rs.getDouble("cantidad"));
                    priceData.put("unidad_medida", rs.getString("unidad_medida"));
                    prices.add(priceData);
                }
                data.put("prices", prices);
            }

            try (Statement supermarketsStmt = conn.createStatement()) {
                ResultSet rs = supermarketsStmt.executeQuery("SELECT id, nombre, coordenadas FROM supermercado");
                while (rs.next()) {
                    Map<String, Object> supermarketData = new HashMap<>();
                    supermarketData.put("id", rs.getInt("id"));
                    supermarketData.put("nombre", rs.getString("nombre"));
                    supermarketData.put("coordenadas", rs.getString("coordenadas"));
                    supermarkets.add(supermarketData);
                }
                data.put("supermarkets", supermarkets);
            }
        }
        return data;
    }

    private Map<Integer, List<Map<String, Object>>> organizeData(List<Product> productList, List<Map<String, Object>> prices) {
        Map<Integer, List<Map<String, Object>>> priceMap = new HashMap<>();
        Map<Integer, Product> productMap = new HashMap<>();
        for (Product p : productList) {
            productMap.put(p.getId(), p);
        }

        for (Map<String, Object> price : prices) {
            int supermarketId = (int) price.get("supermercado");
            priceMap.putIfAbsent(supermarketId, new ArrayList<>());
            Map<String, Object> productInfo = new HashMap<>();
            productInfo.put("id", price.get("producto"));
            productInfo.put("name", price.get("nombre"));
            productInfo.put("units", productMap.get(price.get("producto")).getUnidades());
            productInfo.put("price", price.get("precio"));
            priceMap.get(supermarketId).add(productInfo);
        }

        return priceMap;
    }

    private Map<Integer, Double> calculateDistances(List<Map<String, Object>> supermarkets, Coordinates userLocation) {
        Map<Integer, Double> distances = new HashMap<>();
        GeometryFactory geometryFactory = JTSFactoryFinder.getGeometryFactory();
        Point userPoint = geometryFactory.createPoint(new Coordinate(userLocation.getLat(), userLocation.getLon()));

        for (Map<String, Object> supermarket : supermarkets) {
            String[] coords = supermarket.get("coordenadas").toString().split(",");
            Point supermarketPoint = geometryFactory.createPoint(new Coordinate(
                    Double.parseDouble(coords[0]), Double.parseDouble(coords[1])
            ));
            distances.put((int) supermarket.get("id"), userPoint.distance(supermarketPoint));
        }

        return distances;
    }

    private String formatOutput(List<Integer> bestCombo, Map<Integer, List<Map<String, Object>>> priceMap, List<Map<String, Object>> supermarkets) {
        Map<String, List<Map<String, Object>>> result = new LinkedHashMap<>();
        Map<Integer, String> supermarketNames = new HashMap<>();
        for (Map<String, Object> supermarket : supermarkets) {
            supermarketNames.put((int) supermarket.get("id"), supermarket.get("nombre").toString());
        }

        for (int supermarketId : bestCombo) {
            String supermarketName = supermarketNames.get(supermarketId);
            result.put(supermarketName, priceMap.get(supermarketId));
        }

        return new Gson().toJson(result);
    }

    private String optimizeShopping(int userId, List<Product> productList, Coordinates userLocation) {
        try {
            Map<String, Object> data = fetchData(userId, getProductIds(productList));
            int userPref = (int) data.get("user_pref");
            List<Map<String, Object>> prices = (List<Map<String, Object>>) data.get("prices");
            List<Map<String, Object>> supermarkets = (List<Map<String, Object>>) data.get("supermarkets");

            Map<Integer, List<Map<String, Object>>> priceMap = organizeData(productList, prices);
            Map<Integer, Double> distances = calculateDistances(supermarkets, userLocation);

            double minScore = Double.MAX_VALUE;
            List<Integer> bestCombo = new ArrayList<>();
            double bestCost = 0;
            double bestDistance = 0;

            List<Integer> allSupermarkets = new ArrayList<>(priceMap.keySet());
            int totalSupermarkets = allSupermarkets.size();
            for (int r = 1; r <= totalSupermarkets; r++) {
                List<List<Integer>> combinations = generateCombinations(allSupermarkets, r);
                for (List<Integer> combo : combinations) {
                    double cost = 0;
                    double distance = 0;
                    Set<Integer> visitedSupermarkets = new HashSet<>();

                    for (int supermarketId : combo) {
                        if (priceMap.containsKey(supermarketId)) {
                            cost += priceMap.get(supermarketId).stream()
                                    .mapToDouble(p -> (double) p.get("price") * (int) p.get("units"))
                                    .sum();
                            if (!visitedSupermarkets.contains(supermarketId)) {
                                distance += distances.get(supermarketId);
                                visitedSupermarkets.add(supermarketId);
                            }
                        }
                    }

                    if (!visitedSupermarkets.isEmpty()) {
                        distance += distances.get(combo.get(0));
                    }

                    double score = cost * (1 - userPref / 10.0) + distance * (userPref / 10.0);
                    if (score < minScore) {
                        minScore = score;
                        bestCombo = combo;
                        bestCost = cost;
                        bestDistance = distance;
                    }
                }
            }

            String resultJson = formatOutput(bestCombo, priceMap, supermarkets);
            return resultJson;
        } catch (SQLException e) {
            e.printStackTrace();
            return null;
        }
    }

    private List<Integer> getProductIds(List<Product> productList) {
        List<Integer> ids = new ArrayList<>();
        for (Product product : productList) {
            ids.add(product.getId());
        }
        return ids;
    }

    private List<List<Integer>> generateCombinations(List<Integer> list, int size) {
        List<List<Integer>> combinations = new ArrayList<>();
        int n = list.size();
        int[] indices = new int[size];
        if (size <= n) {
            for (int i = 0; i < size; i++) {
                indices[i] = i;
            }
            combinations.add(getCombination(list, indices));
            while (true) {
                int i = size - 1;
                while (i >= 0 && indices[i] == i + n - size) {
                    i--;
                }
                if (i < 0) {
                    break;
                }
                indices[i]++;
                for (int j = i + 1; j < size; j++) {
                    indices[j] = indices[j - 1] + 1;
                }
                combinations.add(getCombination(list, indices));
            }
        }
        return combinations;
    }

    private List<Integer> getCombination(List<Integer> list, int[] indices) {
        List<Integer> combination = new ArrayList<>();
        for (int index : indices) {
            combination.add(list.get(index));
        }
        return combination;
    }
}

class Product {
    private int id;
    private String nombre;
    private String marca;
    private double cantidad;
    private String unidad_medida;
    private String detalles;
    private int unidades;

    // Getters and Setters
}

class Coordinates {
    private double lat;
    private double lon;

    // Getters and Setters
}
