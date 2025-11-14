# NFT Minting Dashboard

Admin dashboard for monitoring and managing NFT minting operations.

## Features

- ✅ **Authentication**: Secure login with JWT tokens
- ✅ **Real-time Statistics**: Live dashboard stats (total mints, completed, pending, failed)
- ✅ **Mint Request Management**: View all mint requests with pagination
- ✅ **Search & Filter**: Search by wallet, email, prize ID, event ID
- ✅ **Status Filtering**: Filter by mint status (pending, processing, completed, failed)
- ✅ **Detailed View**: View complete mint request details in modal
- ✅ **Real-time Updates**: WebSocket integration for live updates
- ✅ **Modern UI**: Dark theme with responsive design

## Access

Navigate to: `http://localhost:3000/dashboard`

## Default Credentials

Set these in your `.env` file:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
```

⚠️ **Change these in production!**

## API Endpoints

### Authentication

**POST** `/api/dashboard/login`
```json
{
  "username": "admin",
  "password": "admin123"
}
```

Response:
```json
{
  "success": true,
  "token": "jwt_token_here",
  "expiresIn": "24h"
}
```

### Dashboard Stats

**GET** `/api/dashboard/stats`
Headers: `X-Auth-Token: <token>`

Response:
```json
{
  "totalMints": 150,
  "statusStats": {
    "pending": 10,
    "processing": 5,
    "completed": 130,
    "failed": 5
  },
  "recentActivity": 25,
  "totalUsers": 120,
  "totalWinners": 130,
  "successRate": "86.67"
}
```

### Mint Requests

**GET** `/api/dashboard/mints?page=1&limit=20&status=completed`
Headers: `X-Auth-Token: <token>`

Query Parameters:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20)
- `status` - Filter by status (optional)

### Search

**GET** `/api/dashboard/search?q=0x123...&field=wallet`
Headers: `X-Auth-Token: <token>`

Query Parameters:
- `q` - Search query (required)
- `field` - Search field: `wallet`, `email`, `prize_id`, `event_id` (optional, searches all if not specified)

### Mint Details

**GET** `/api/dashboard/mints/:mint_id`
Headers: `X-Auth-Token: <token>`

## Dashboard Sections

### Statistics Cards

- **Total Mints**: Total number of mint requests
- **Completed**: Successfully minted NFTs
- **Pending**: Waiting to be processed
- **Failed**: Failed mint attempts
- **Total Users**: Number of unique users
- **Success Rate**: Percentage of successful mints

### Mint Requests Table

Displays:
- Mint ID
- User information (name)
- Wallet address
- Prize ID
- Status (with color-coded badges)
- NFT ID (if minted)
- Transaction hash (if completed)
- Created timestamp
- View details button

### Search & Filters

- **Search Bar**: Search across multiple fields
- **Field Selector**: Narrow search to specific field
- **Status Filter**: Filter by mint status
- **Clear Filters**: Reset all filters

## WebSocket Events

The dashboard automatically connects to WebSocket for real-time updates:

- `mintStarted` - New mint request received
- `mintComplete` - Mint successfully completed
- `mintFailed` - Mint failed

## Security

- JWT token-based authentication
- Tokens stored in localStorage
- Auto-logout on token expiration or 401 response
- All API calls require authentication token

## Customization

### Change Default Credentials

Update `.env`:
```env
ADMIN_USERNAME=your_username
ADMIN_PASSWORD=your_secure_password
JWT_SECRET=your_jwt_secret_key
```

### Styling

Modify `public/dashboard/styles.css` to customize:
- Colors (CSS variables in `:root`)
- Layout
- Typography
- Component styles

## Troubleshooting

### Can't Login

1. Check `.env` has `ADMIN_USERNAME` and `ADMIN_PASSWORD` set
2. Verify JWT_SECRET is configured
3. Check browser console for errors

### No Data Showing

1. Verify database connection
2. Check that mint requests exist in database
3. Verify authentication token is valid
4. Check browser network tab for API errors

### WebSocket Not Connecting

1. Verify WebSocket server is running
2. Check CORS settings
3. Verify Socket.IO client library is loaded

## Production Considerations

1. **Change Default Credentials**: Update admin username/password
2. **Use Strong JWT Secret**: Generate a secure random string
3. **HTTPS**: Use HTTPS in production
4. **Rate Limiting**: Consider adding rate limiting to dashboard endpoints
5. **Session Management**: Consider implementing proper session management
6. **Audit Logging**: Log all dashboard access and actions
7. **Role-Based Access**: Implement multiple user roles if needed

