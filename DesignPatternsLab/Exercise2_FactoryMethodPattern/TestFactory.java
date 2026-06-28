package Exercise2_FactoryMethodPattern;

public class TestFactory {
    public static void main(String[] args) {

        System.out.println("--- Word Document ---");
        DocumentFactory wordFactory = new WordFactory();
        wordFactory.openDocument();

        System.out.println("\n--- PDF Document ---");
        DocumentFactory pdfFactory = new PdfFactory();
        pdfFactory.openDocument();

        System.out.println("\n--- Excel Document ---");
        DocumentFactory excelFactory = new ExcelFactory();
        excelFactory.openDocument();
    }
}