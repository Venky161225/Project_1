# 🌍 Amadeus Travel Booking Platform

A complete travel booking application built with the Amadeus SDK that allows users to search and book flights and hotels with advanced filtering, sorting, and seat selection features.

![Travel Booking](https://img.shields.io/badge/Travel-Booking-blue)
![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![Express](https://img.shields.io/badge/Express-4.18+-lightgrey)
![HTTPS](https://img.shields.io/badge/HTTPS-Enabled-success)

## 🚀 Live Demo

- **HTTPS Development**: `https://localhost:3443`
- **HTTP Fallback**: `http://localhost:3001`

## ✨ Features

### 🛫 Flight Booking
- **Global Flight Search**: Search flights between 100+ international destinations
- **Interactive Seatmaps**: Visual aircraft layouts with real-time seat availability
- **Smart Seat Selection**: Choose window, aisle, or premium seats with pricing
- **Multi-cabin Support**: Economy, Premium Economy, Business, and First Class
- **Advanced Filters**: Filter by airline, price, cabin class, and direct flights

### 🏨 Hotel Booking  
- **50+ Cities**: Dropdown selection of major international destinations
- **Smart Filtering**: Filter by star rating, price range, and guest count
- **Dynamic Sorting**: Sort by price (low/high), rating, or name
- **Real-time Results**: Live filtering as you adjust criteria

### 🔒 Security & Performance
- **HTTPS Support**: SSL/TLS encryption for secure transactions
- **Self-signed Certificates**: Development-ready SSL setup
- **Security Headers**: HSTS, CSP, and other security best practices
- **Responsive Design**: Mobile-first, Bootstrap-powered UI

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** ([Download here](https://nodejs.org/))
- **Git** ([Download here](https://git-scm.com/))

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/amadeus-travel-booking.git
   cd amadeus-travel-booking
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment**:
   ```bash
   cp .env.example .env
   ```

4. **Generate SSL certificates** (for HTTPS):
   ```bash
   # Windows
   scripts\generate-ssl.bat
   
   # Linux/macOS
   chmod +x scripts/generate-ssl.sh
   ./scripts/generate-ssl.sh
   ```

5. **Start the server**:
   ```bash
   npm start
   ```

6. **Open your browser**:
   - **HTTPS**: `https://localhost:3443` (recommended)
   - **HTTP**: `http://localhost:3001`

> **Note**: Browser will show security warning for self-signed certificates - this is normal for development. Click "Advanced" → "Proceed to localhost".

## Setup with Real API Data (Optional)

1. **Get Amadeus API credentials**:
   - Sign up at [Amadeus for Developers](https://developers.amadeus.com/)
   - Create a new application to get your API key and secret

2. **Configure real API**:
   - Copy `.env.example` to `.env`
   - Add your credentials:
   ```
   AMADEUS_CLIENT_ID=your_actual_client_id
   AMADEUS_CLIENT_SECRET=your_actual_client_secret
   USE_MOCK_DATA=false
   ```

3. **Run with real data**:
   ```bash
   npm start
   ```

## Usage

1. **Search Flights**:
   - Enter origin and destination airport codes (e.g., NYC, LAX)
   - Select departure and return dates
   - Choose number of adults
   - Click "Search Flights"

2. **Search Hotels**:
   - Enter destination city code
   - Select check-in and check-out dates
   - Click "Search Hotels"

3. **Select Seats** (Optional):
   - Click "View Seatmap" on any flight to see the aircraft layout
   - View seat availability, pricing, and characteristics (window/aisle/premium)
   - Click seats to select/deselect them
   - See real-time pricing for seat fees
   - Confirm your seat selection

4. **Book Your Trip**:
   - Select your preferred flight from the results
   - Choose specific seats if desired (optional)
   - Select your preferred hotel from the results
   - Review your selections in the booking summary including seat fees
   - Book individually or book the complete trip together

## API Endpoints

- `POST /api/flights/search` - Search for flights
- `POST /api/flights/seatmap` - Get seatmap for a specific flight
- `POST /api/flights/book` - Book a flight with optional seat selection (simulation)
- `POST /api/hotels/search` - Search for hotels
- `POST /api/hotels/book` - Book a hotel (simulation)

## Seatmap Features

- **Visual Aircraft Layout**: Interactive seat grid showing the actual aircraft configuration
- **Seat Status Indicators**: 
  - Green: Available seats
  - Red: Occupied seats
  - Blue: Your selected seats
- **Pricing Information**: Hover over seats to see individual pricing
- **Seat Characteristics**: 
  - Window seats (marked with W)
  - Aisle seats (marked with A)
  - Business class (thick borders)
  - Premium economy (dashed borders)
- **Multi-segment Support**: View seatmaps for connecting flights
- **Real-time Selection**: Click seats to select/deselect with live price updates

## Real API Integration

- **Live Flight Data**: Uses real Amadeus API for flight search with current pricing and availability
- **Real Hotel Data**: Searches actual hotels with live pricing and availability
- **Advanced Search**: Supports cabin class filtering, price limits, airline preferences
- **Comprehensive Coverage**: Access to global flight and hotel inventory
- **Real-time Pricing**: All prices are current and reflect actual market rates

## Important Notes

- This application uses real Amadeus API data for flights and hotels
- Bookings are simulated for demo purposes - implement payment processing for production
- Add user authentication and booking management for production use
- Consider implementing rate limiting and caching for better performance
- Seatmap data uses mock fallback when real seatmaps aren't available

## Common Airport/City Codes

- NYC (New York)
- LAX (Los Angeles)
- LHR (London Heathrow)
- CDG (Paris Charles de Gaulle)
- NRT (Tokyo Narita)
- SYD (Sydney)
- DXB (Dubai)

## Troubleshooting

- Make sure your Amadeus API credentials are correct
- Check that you're using valid airport/city codes
- Ensure dates are in the future
- Some destinations may have limited availability in the test environment