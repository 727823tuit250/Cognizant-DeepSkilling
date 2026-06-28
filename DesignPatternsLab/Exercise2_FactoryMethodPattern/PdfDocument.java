package Exercise2_FactoryMethodPattern;

public class PdfDocument implements Document {
    public void open()  { System.out.println("Opening PDF Document (.pdf)"); }
    public void save()  { System.out.println("Saving PDF Document (.pdf)"); }
    public void close() { System.out.println("Closing PDF Document (.pdf)"); }
}