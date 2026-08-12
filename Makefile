NAME := k2f
BIN  ?= $(HOME)/.local/bin

COMPILE_FLAGS := --allow-read --allow-write

.PHONY: build check test lint fmt clean

## build: compile k2f and install it into $(BIN)
build:
	deno compile $(COMPILE_FLAGS) --output $(NAME) src/main.ts
	mkdir -p $(BIN)
	mv $(NAME) $(BIN)/$(NAME)
	@echo "installed $(BIN)/$(NAME)"

## check: type-check
check:
	deno check src/ test/

## test: unit tests; set K2F_GOLDEN_BOOK and K2F_GOLDEN_ANNOTATIONS for the golden test
test:
	deno test --allow-read --allow-env

## lint, fmt
lint:
	deno lint

fmt:
	deno fmt .

## clean: remove an installed binary and any build left behind by a failed compile
clean:
	rm -f $(NAME) $(BIN)/$(NAME)
