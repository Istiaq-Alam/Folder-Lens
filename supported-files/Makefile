# Extensionless build file — detected by name, not by extension.
CC := gcc
CFLAGS := -Wall -Wextra -std=c11

.PHONY: all clean run

all: greeting

greeting: greeting.c
	$(CC) $(CFLAGS) -o greeting greeting.c

run: greeting
	./greeting

clean:
	rm -f greeting
