# Authentication Flow and Folder Structure

## Authentication flow

```mermaid
flowchart TD
    A[Register: submit name, email, password] --> B[Validate input]
    B -->|Invalid or email already exists| X[Return error]
    B -->|Valid| C[Hash password with bcrypt]
    C --> D[Save user and password hash in MongoDB]
    D --> E[Return success]

    F[Login: submit email and password] --> G[Find user by email]
    G -->|Not found| Y[Return generic login error]
    G -->|Found| H[Compare submitted password with bcrypt hash]
    H -->|No match| Y
    H -->|Match| I[Sign JWT with user ID and expiry]
    I --> J[Set JWT in HttpOnly cookie]
    J --> K[Return success]

    L[Request protected route] --> M[Read JWT from cookie]
    M -->|Missing or invalid/expired| N[Return 401 Unauthorized]
    M -->|Valid| O[Verify JWT and identify user]
    O --> P[Load current user and role]
    P --> Q{Role allowed for route?}
    Q -->|No| R[Return 403 Forbidden]
    Q -->|Yes| S[Run route handler]

    T[Logout] --> U[Clear the auth cookie]
    U --> V[Return success]
```

### Security notes

- Store only the bcrypt password hash, never the plaintext password.
- Set the cookie with `httpOnly`, `secure` in production, and an appropriate `sameSite` policy. Cookie parsing must be enabled before the auth middleware.
- Read authorization roles from the verified user record (for example, `req.user.role`), not from `req.body`; public registration should not allow users to grant themselves a privileged role.
- Clear the cookie using the same cookie name and compatible options used when setting it.

## Suggested project structure

```text
WinterInternshipBackend/
├── config/
│   └── cloudinary.js
├── controllers/
│   └── authController.js       # Register, login, and logout handlers
├── middleware/
│   ├── authenticate.js         # Verify cookie JWT and set req.user
│   ├── checkRole.js            # Authorize using req.user.role
│   ├── logger.js
│   └── upload.js
├── models/
│   └── userModel.js            # User profile, role, and password hash
├── routes/
│   ├── authRoutes.js           # Public register/login and logout endpoints
│   └── userRoutes.js           # User endpoints; protect as needed
├── .env                       # Secrets and connection settings; do not commit
├── bcrypt.js                  # Existing bcrypt demo (can be removed when no longer needed)
├── jwt-demo.js                # Existing JWT demo (can be removed when no longer needed)
├── package.json
└── server.js                  # Express setup, MongoDB connection, and route mounting
```

The `controllers/` directory and the `authenticate.js` and `authRoutes.js` files are proposed additions; the other listed files already exist in the project.
