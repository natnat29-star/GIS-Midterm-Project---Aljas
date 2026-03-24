# Simple Delivery Tracker - Iligan City

A delivery tracking application for Iligan City, Philippines built with HTML, CSS, JavaScript, Leaflet.js, and Supabase.

## Files Created

- `index.html` - Main HTML file
- `style.css` - CSS styles
- `app.js` - JavaScript application logic
- `supabase_locations.sql` - SQL script for Supabase table

## Setup Instructions

### 1. Supabase Setup

1. Go to [Supabase](https://supabase.com) and create a new project
2. Go to **SQL Editor** in the Supabase dashboard
3. Copy the contents of `supabase_locations.sql` and run it
4. Go to **Project Settings** > **API**
5. Copy your **Project URL** and **anon public** key

### 2. Configure the Application

1. Open `app.js` in a text editor
2. Replace the placeholder values:

```javascript
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
```

With your actual Supabase credentials:

```javascript
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key';
```

### 3. Run the Application

Open `index.html` in a web browser.

## Features

- **Create**: Click on the map or use "Add Location" button to add new delivery locations
- **Read**: View all locations as markers on the map and in the sidebar list
- **Update**: Click "Edit" on any location to modify its details
- **Delete**: Remove locations with the "Delete" button
- **Filter**: Filter locations by status (Pending, In Transit, Delivered, Cancelled)
- **Interactive Map**: Pan, zoom, and click on markers to see details

## Map Bounds

The map is restricted to Iligan City area:
- Center: 8.2469° N, 124.2430° E
- Bounds: 8.15° - 8.35° N, 124.15° - 124.35° E

## Data Fields

- **name**: Location name (required)
- **description**: Detailed description
- **latitude/longitude**: Coordinates
- **status**: pending, in_transit, delivered, cancelled
- **recipient_name**: Name of recipient
- **recipient_contact**: Contact information
