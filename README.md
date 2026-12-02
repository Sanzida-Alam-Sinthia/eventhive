
# EventHive

EventHive is a scalable and modular backend platform designed to simplify event management, ticket reservations, seat availability tracking, and role-based access for event organizers and attendees.

## Live Deployment URL

Coming soon.

## Interview Video

https://drive.google.com/drive/folders/1wuTkgaLRVCBkH08pIQjFJIvWgNbYqnUJ?usp=drive_link

## Technology Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Raw SQL
- bcrypt
- JSON Web Token (JWT)
- Error Handling

## Setup Instructions

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file in the root directory using the provided `.env.example` file:

   ```env
   PORT=3000
   DATABASE_URL=database_connection_string
   JWT_SECRET=jwt_secret
   JWT_EXPIRES_IN=7d
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

The server will be available at `http://localhost:3000`.

## Authentication

Protected endpoints require a JWT token in the Authorization header.

```text
Authorization: Bearer <JWT_TOKEN>
```

Both raw JWT tokens and Bearer tokens are supported.

## API Documentation

### Authentication Module

| Method | Endpoint | Access | Request Body |
|---|---|---|---|
| POST | `/api/v1/auth/signup` | Public | name, email, password, role (optional) |
| POST | `/api/v1/auth/login` | Public | email, password |

- Signup registers a new user with a hashed password and defaults to the `attendee` role.
- Login authenticates the user and returns a JWT token and user information.
- Supported roles: `attendee` and `organizer`.

| Endpoint | Success Response | Error Codes |
|---|---|---|
| Signup | 201 - Registered user | 400, 409 |
| Login | 200 - JWT token and user information | 400, 401 |

### Events Module

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/events` | Organizer | Create an event |
| GET | `/api/v1/events` | Public | Retrieve all events |
| GET | `/api/v1/events/:id` | Public | Retrieve an event with organizer details |
| PATCH | `/api/v1/events/:id` | Event owner (Organizer) | Update an event |
| DELETE | `/api/v1/events/:id` | Event owner (Organizer) | Delete an event |

**Request Fields and Parameters**

- Create Event: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (all required).
- Update Event: Same fields as Create Event, with at least one field required.
- `id`: Event ID used as a path parameter.
- `search`: Optional query parameter for case-insensitive partial matching by title or description.

**Business Rules**

- Available seats are initialized to total seats.
- Events are returned in newest-first order.
- Only the event owner with organizer permission can update or delete an event.
- Updating total seats recalculates available seats based on confirmed tickets. Capacity cannot be lower than confirmed tickets.
- Price changes apply only to future bookings.
- Events with confirmed bookings cannot be deleted. Cancelled bookings are removed through cascade deletion.

| Endpoint | Success Response | Error Codes |
|---|---|---|
| Create Event | 201 - Created event | 400, 401, 403 |
| Get All Events | 200 - Array of events | 400 |
| Get Single Event | 200 - Event with organizer details | 400, 404 |
| Update Event | 200 - Updated event | 400, 401, 403, 404 |
| Delete Event | 200 - Null data | 400, 401, 403, 404 |

### Bookings Module

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/v1/bookings` | Authenticated user | Book event tickets |
| GET | `/api/v1/bookings` | Authenticated user | Retrieve own bookings |
| PATCH | `/api/v1/bookings/:id/cancel` | Booking owner | Cancel a booking |

**Request Fields and Parameters**

- Book Event Tickets: `event_id`, `tickets_booked` (both required).
- Cancel Booking: `id` (Booking ID as a path parameter).

**Business Rules**

- Attendees and organizers can book tickets, but organizers cannot book their own events.
- Bookings require sufficient available seats and an upcoming event.
- Total price is calculated automatically, available seats are decreased, and booking status is set to `confirmed`.
- Users can retrieve and cancel only their own bookings.
- Booking history includes event details and is ordered from newest to oldest.
- Cancelled bookings and bookings for past events cannot be cancelled again.
- Cancellation changes the booking status to `cancelled` and restores available seats.

| Endpoint | Success Response | Error Codes |
|---|---|---|
| Book Event Tickets | 201 - Created booking | 400, 401, 403, 404 |
| Get User Bookings | 200 - Array of bookings | 401 |
| Cancel Booking | 200 - Updated booking | 400, 401, 403, 404, 409 |

## Error Handling

The application uses centralized error-handling middleware with a custom `AppError` class.

Success responses contain `success`, `message` and `data`. Error responses contain `success` and `message`, with an `errors` array for validation failures.

| Status Code | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Invalid input or business rule violation |
| 401 | Missing, expired or invalid token |
| 403 | Insufficient permissions |
| 404 | Resource not found |
| 409 | Duplicate email or conflicting booking status |
| 500 | Internal server error |
