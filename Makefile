ENV := prod
DOCKER_COMPOSE_FILE := ./app/docker-compose.prod.yml

ifeq ($(ENV), dev)
	DOCKER_COMPOSE_FILE = ./app/docker-compose.dev.yml
endif

SECRETS_DIR=app/secrets
ENV_DIR=app
MIGRATION_NAME ?= init
FRONTEND_DIR=./app/frontend
BACKEND_DIR=./app/backend
SHARED_DIR=./app/shared
DIST_DIR=./app/shared/dist
APP_DIR=./app
SSL_DIR=./app/ssl

all: up

refresh: build up

pull:
	git pull --ff-only
	$(MAKE) install
	$(MAKE) check

build:
	docker compose -f $(DOCKER_COMPOSE_FILE) build

up: env ssl install secrets shared
	docker compose -f $(DOCKER_COMPOSE_FILE) up -d
	$(MAKE) initdb

watch:
	@if [ "$(ENV)" = "dev" ]; then \
		docker compose -f $(DOCKER_COMPOSE_FILE) watch; \
	else \
		echo "'Watch' command is only available in dev environment"; \
	fi

# Build shared for dev
shared:
	cd $(APP_DIR) && npm run build:shared

down:
	docker compose -f $(DOCKER_COMPOSE_FILE) down

install: $(APP_DIR)/node_modules/.package-lock.json

$(APP_DIR)/node_modules/.package-lock.json: $(APP_DIR)/package.json $(APP_DIR)/package-lock.json
	@echo "Installing frontend packages..."
	cd $(APP_DIR) && npm ci

check: shared check-back check-front

check-back: install
	@echo "checking format"
	cd $(BACKEND_DIR) && npx prisma generate
	cd $(BACKEND_DIR) && npm run build
	cd $(BACKEND_DIR) && npm run lint

check-front: install
	@echo "checking format"
	cd $(FRONTEND_DIR) && npm run build
	cd $(FRONTEND_DIR) && npm run lint

lint-front:
	cd $(FRONTEND_DIR) && npm run lint && cd ../..
lint-back:
	cd $(BACKEND_DIR) && npm run lint && cd ../..

type-front:
	cd $(FRONTEND_DIR) && npm run type-check && cd ../..

secrets:
	@mkdir -p $(SECRETS_DIR)

	@if [ ! -s $(SECRETS_DIR)/db_password.txt ]; then \
		openssl rand -hex 32 | tr -dc 'A-Za-z0-9@%^*_+=-' | head -c 16 > "$(SECRETS_DIR)/db_password.txt"; \
	fi;

	@if [ ! -s $(SECRETS_DIR)/jwt_secret.txt ]; then \
		openssl rand -hex 32 | tr -dc 'A-Za-z0-9@%^*_+=-' | head -c 16 > "$(SECRETS_DIR)/jwt_secret.txt"; \
	fi

fclean: down
	docker compose -f $(DOCKER_COMPOSE_FILE) down --rmi all --volumes --remove-orphans
	rm -rf $(DIST_DIR)

re: fclean shared
	docker compose -f $(DOCKER_COMPOSE_FILE) build --no-cache
	$(MAKE) up
	$(MAKE) initdb

initdb:
	docker compose -f $(DOCKER_COMPOSE_FILE) exec backend npx prisma migrate deploy
	cd $(BACKEND_DIR) && npx prisma generate

# how to use: make migrate MIGRATION_NAME="Your_migration_name_between_double_quotes"
migrate:
	@cd app/backend && \
	DB_HOST=localhost \
	DB_PORT=5432 \
	DB_NAME=mydb \
	DB_USER=the_boss \
	DB_PASSWORD_FILE=../secrets/db_password.txt \
	npx prisma migrate dev --name $(MIGRATION_NAME)

studio:
	@cd app/backend && \
	DB_HOST=localhost \
	DB_PORT=5432 \
	DB_NAME=mydb \
	DB_USER=the_boss \
	DB_PASSWORD_FILE=../secrets/db_password.txt \
	npx prisma studio

ssl:
ifneq ($(ENV),dev)
	@if [ ! -s $(SSL_DIR)/transcendence.crt ] || [ ! -s $(SSL_DIR)/transcendence.key ]; then \
		mkdir -p $(SSL_DIR)  && \
		openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
			-keyout $(SSL_DIR)/transcendence.key \
			-out $(SSL_DIR)/transcendence.crt \
			-subj "/C=CH/ST=Vaud/L=Lausanne/O=42Lausanne/CN=192.168.122.1" \
			-addext "subjectAltName=IP:192.168.122.1,IP:127.0.0.1,DNS:localhost" && \
		chmod 644 $(SSL_DIR)/transcendence.crt && \
		chmod 600 $(SSL_DIR)/transcendence.key ; \
	else \
		echo "SSL already created in $(SSL_DIR)"; \
	fi
endif


env:
	@if [ ! -s $(APP_DIR)/.env ]; then \
		cp $(APP_DIR)/.env.example $(APP_DIR)/.env  && \
		echo "The env.example has been copied to the .env file in $(APP_DIR)\n" && \
		echo "Remember to copy the GOOGLE keys to the file!!!\n"; \
	else \
		echo "An env file already exists in $(APP_DIR)" && \
		echo "Please verify that all your keys are included inside"; \
	fi

logs-back:
	docker compose -f $(DOCKER_COMPOSE_FILE) logs backend -f

logs-front:
	docker compose -f $(DOCKER_COMPOSE_FILE) logs frontend -f

.PHONY: all refresh build up down fclean re secrets migrate initdb install check ssl check-back check-front lint-front lint-back type-front logs-back logs-front env
