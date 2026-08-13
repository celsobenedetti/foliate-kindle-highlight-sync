NAME := k2f
# `deno install` appends /bin itself, so the launcher lands in $(ROOT)/bin.
ROOT ?= $(HOME)/.local

PERMISSIONS := --allow-read --allow-write --allow-env=CLIPPINGS_FILE

.PHONY: build check test lint fmt clean

## build: install k2f into $(ROOT)/bin
#
# The launcher is a few lines of shell that run this checkout's src/main.ts, so
# it needs Deno on the system and it needs this directory to stay where it is.
# Nothing is copied: an edit under src/ takes effect on the next k2f run, with
# no rebuild — and a broken edit breaks the installed command just as directly.
#
# --config is required: `deno install` ignores deno.json unless told about it,
# and the import map lives there.
build:
	deno install -g -f --config deno.json --root $(ROOT) $(PERMISSIONS) --name $(NAME) src/main.ts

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

## clean: uninstall k2f
clean:
	deno uninstall -g --root $(ROOT) $(NAME)
