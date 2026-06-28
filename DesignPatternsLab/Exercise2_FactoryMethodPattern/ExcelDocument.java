package Exercise2_FactoryMethodPattern;

public class ExcelDocument implements Document {
    public void open()  { System.out.println("Opening Excel Document (.xlsx)"); }
    public void save()  { System.out.println("Saving Excel Document (.xlsx)"); }
    public void close() { System.out.println("Closing Excel Document (.xlsx)"); }
}