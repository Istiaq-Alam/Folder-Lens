import java.util.ArrayList;
import java.util.List;

/** Tiny Java demo so Folder Lens can show highlight.js' Java grammar. */
public class Main {
    private final String name;
    private final List<String> notes = new ArrayList<>();

    public Main(String name) {
        this.name = name;
    }

    public void note(String text) {
        notes.add(text);
    }

    public String greeting() {
        return "Hello, " + name + "!";
    }

    public static void main(String[] args) {
        Main app = new Main("Folder Lens");
        app.note("Compiled preview");
        System.out.println(app.greeting());
        System.out.println("Notes: " + app.notes.size());
    }
}
