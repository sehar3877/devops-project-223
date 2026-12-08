# Makefile — Lab 08 model answer. Lab 07's, plus a serve target that runs the
# built site as a twelve-factor service. Settings come from the environment:
#   PORT=8080 APP_ENV=staging make serve

SRC_DIR := src
OUT_DIR := out
SOURCES := $(wildcard $(SRC_DIR)/*.md)
OUTPUTS := $(patsubst $(SRC_DIR)/%.md,$(OUT_DIR)/%.html,$(SOURCES))

.PHONY: all deps check lint build test coverage package serve clean ci help

all: test  ## build and test everything (default)

node_modules: package-lock.json
	npm ci
	@touch node_modules

deps: node_modules  ## install exactly what the lock file says

$(OUT_DIR):
	mkdir -p $(OUT_DIR)

$(OUT_DIR)/%.html: $(SRC_DIR)/%.md package-lock.json | $(OUT_DIR) node_modules
	@echo "  BUILD $< -> $@"
	@npm run --silent build -- $< $@

check: node_modules  ## fail early if there is nothing to build
	@test -d $(SRC_DIR) || { echo "ERROR: source directory $(SRC_DIR) not found"; exit 1; }
	@test -n "$(SOURCES)" || { echo "ERROR: no .md files found in $(SRC_DIR)"; exit 1; }
	@echo "check: $(words $(SOURCES)) source file(s) in $(SRC_DIR)"

lint: node_modules  ## static analysis: seconds, so it runs first
	npm run --silent lint

build: $(OUTPUTS)  ## build every out-of-date page

test: build  ## run the test suite against what was built
	@npm test --silent

coverage: build  ## the tests again, writing coverage/lcov.info for SonarQube
	@mkdir -p coverage
	node --test --experimental-test-coverage \
	  --test-reporter=spec --test-reporter-destination=stdout \
	  --test-reporter=lcov --test-reporter-destination=coverage/lcov.info

package: test  ## produce the versioned artifact
	npm pack

serve: build  ## run the site as a service (settings from the environment)
	node tools/server.js

clean:  ## remove all generated files
	rm -rf $(OUT_DIR) coverage *.tgz

ci: clean deps check lint test package  ## everything, in pipeline order

help:  ## show this help
	@grep -E '^[a-z][a-zA-Z_-]*:.*?## ' $(MAKEFILE_LIST) \
	 | sed 's/:.*## /\t/' | column -t -s "$$(printf '\t')"
