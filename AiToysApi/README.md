# AiToys API

Python backend project for AI Toys platform.

## Quick Start

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure environment

Copy the example environment file and configure:

```bash
cp .env.dev .env
```

Edit `.env` to set your database and Redis credentials.

### 3. Run the server

```bash
python main.py
```

Or with uvicorn:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Access API docs

Open http://localhost:8000/docs in your browser.

## Project Structure

```
AiToysApi/
├── config/              # YAML configuration files
│   ├── dev.yml         # Development environment
│   └── prod.yml        # Production environment
├── manage/              # Core management layer
│   ├── config/         # Configuration loader
│   └── database/       # PostgreSQL & Redis managers
├── utils/              # Common utilities
│   ├── crypto.py       # AES encryption
│   ├── logger.py       # Structured logging
│   ├── response.py     # Unified API response
│   ├── page_util.py    # Pagination
│   ├── llm_util.py     # LLM utilities
│   └── scheduler_util.py
├── middleware/         # Gateway middleware
│   ├── auth_middle.py  # Authentication
│   ├── limit_middle.py # Rate limiting
│   ├── risk_middle.py  # Risk control
│   ├── crypto_middle.py # Request encryption
│   └── log_middle.py   # Request logging
├── model/              # Data models
│   ├── entity/         # ORM entities
│   └── payload/        # Request/Response models
├── repository/         # Data access layer
├── service/            # Business logic layer
├── handler/            # API route handlers
├── main.py            # Application entry point
└── requirements.txt
```

## Configuration

Configuration is managed via YAML files in the `config/` directory:

- `dev.yml` - Development environment
- `prod.yml` - Production environment

Set the environment with:

```bash
export APP_ENV=dev  # or prod
```

## API Endpoints

### Authentication

- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/change-password` - Change password
- `GET /api/v1/auth/verify` - Verify token

### Users

- `GET /api/v1/users/me` - Get current user profile
- `PUT /api/v1/users/me` - Update profile
- `DELETE /api/v1/users/me` - Delete account
- `GET /api/v1/users/me/devices` - Get user's devices

### Devices

- `POST /api/v1/devices/register` - Register device
- `GET /api/v1/devices/my` - List user's devices
- `GET /api/v1/devices/{device_id}` - Get device details
- `PUT /api/v1/devices/{device_id}` - Update device
- `DELETE /api/v1/devices/{device_id}` - Delete device
- `POST /api/v1/devices/heartbeat` - Device heartbeat

## License

Proprietary
