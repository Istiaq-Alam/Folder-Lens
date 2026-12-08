#include <stdio.h>
#include <string.h>

#define MAX_NAME 64

typedef struct {
    char name[MAX_NAME];
    int visits;
} Visitor;

static void record_visit(Visitor *visitor, const char *name) {
    strncpy(visitor->name, name, MAX_NAME - 1);
    visitor->name[MAX_NAME - 1] = '\0';
    visitor->visits += 1;
}

int main(void) {
    Visitor visitor = { .name = "", .visits = 0 };
    record_visit(&visitor, "Folder Lens");

    printf("Hello, %s (visit %d)\n", visitor.name, visitor.visits);
    return 0;
}
