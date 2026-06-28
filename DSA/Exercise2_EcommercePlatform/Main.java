package DSA.Exercise2_EcommercePlatform;
public class Main {

    public static void main(String[] args) {

        Product[] products = {

            new Product(101, "Laptop", "Electronics"),
            new Product(102, "Mouse", "Electronics"),
            new Product(103, "Keyboard", "Electronics"),
            new Product(104, "Shoes", "Fashion"),
            new Product(105, "Bag", "Fashion")

        };

        // Linear Search
        System.out.println("Linear Search:");

        Product result1 = Search.linearSearch(products, 104);

        if (result1 != null) {
            result1.display();
        } else {
            System.out.println("Product Not Found");
        }

        System.out.println();

        // Binary Search
        System.out.println("Binary Search:");

        Product result2 = Search.binarySearch(products, 104);

        if (result2 != null) {
            result2.display();
        } else {
            System.out.println("Product Not Found");
        }
    }
}