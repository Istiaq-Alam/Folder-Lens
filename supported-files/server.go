package main

import (
	"fmt"
	"net/http"
)

type status struct {
	Name  string
	Files int
}

func (s status) String() string {
	return fmt.Sprintf("%s (%d files)", s.Name, s.Files)
}

func main() {
	handler := func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintln(w, status{Name: "Folder Lens", Files: 9})
	}
	fmt.Println("Listening on :8080")
	http.ListenAndServe(":8080", http.HandlerFunc(handler))
}
