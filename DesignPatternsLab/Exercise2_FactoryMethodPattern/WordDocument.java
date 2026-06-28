package Exercise2_FactoryMethodPattern;

public class WordDocument implements Document {
    public void open()  { System.out.println("Opening Word Document (.docx)"); }
    public void save()  { System.out.println("Saving Word Document (.docx)"); }
    public void close() { System.out.println("Closing Word Document (.docx)"); }
}