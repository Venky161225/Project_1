const express = require('express');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const Amadeus = require('amadeus');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

// Initialize Amadeus SDK (Mock Mode)
let amadeus = null;
const USE_MOCK_DATA = process.env.USE_MOCK_DATA === 'true' || !process.env.AMADEUS_CLIENT_ID || !process.env.AMADEUS_CLIENT_SECRET;

if (!USE_MOCK_DATA) {
  try {
    amadeus = new Amadeus({
      clientId: process.env.AMADEUS_CLIENT_ID,
      clientSecret: process.env.AMADEUS_CLIENT_SECRET,
      hostname: 'production'
    });
    console.log('✅ Amadeus SDK initialized with real API credentials');
  } catch (error) {
    console.log('❌ Failed to initialize Amadeus SDK, falling back to mock data');
    console.log('🔧 Running in MOCK DATA mode for testing');
  }
} else {
  console.log('🔧 Running in MOCK DATA mode - perfect for testing all features!');
  console.log('💡 Set AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET in .env to use real data');
}

// Security middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://yourdomain.com', 'https://www.yourdomain.com'] 
    : true,
  credentials: true
}));

// Security headers
app.use((req, res, next) => {
  // HTTPS Security Headers
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  
  // General security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  // Content Security Policy
  res.setHeader('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; " +
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; " +
    "font-src 'self' https://cdnjs.cloudflare.com; " +
    "img-src 'self' data: https:; " +
    "connect-src 'self' https://api.amadeus.com;"
  );
  
  next();
});

app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// Search flights
app.post('/api/flights/search', async (req, res) => {
  try {
    const { origin, destination, departureDate, returnDate, adults, cabinRestrictions, includedAirlineCodes, maxPrice } = req.body;
    
    // Validate required parameters
    if (!origin || !destination || !departureDate) {
      return res.status(400).json({ error: 'Missing required parameters: origin, destination, departureDate' });
    }

    const searchParams = {
      originLocationCode: origin,
      destinationLocationCode: destination,
      departureDate: departureDate,
      adults: adults || 1,
      max: 20, // Increased for more options
      currencyCode: req.body.currency || 'USD'
    };

    // Add optional parameters
    if (returnDate) {
      searchParams.returnDate = returnDate;
    }
    
    if (cabinRestrictions) {
      searchParams.travelClass = cabinRestrictions; // ECONOMY, PREMIUM_ECONOMY, BUSINESS, FIRST
    }
    
    if (includedAirlineCodes) {
      searchParams.includedAirlineCodes = includedAirlineCodes;
    }
    
    if (maxPrice) {
      searchParams.maxPrice = maxPrice;
    }

    // Add international flight specific parameters
    searchParams.nonStop = req.body.nonStop || false; // Allow connecting flights for international routes
    searchParams.maxPrice = req.body.maxPrice || 10000; // Higher default for international flights
    
    console.log('Searching flights with params:', searchParams);
    
    let flightData;
    
    if (amadeus && !USE_MOCK_DATA) {
      // Use real Amadeus API
      const response = await amadeus.shopping.flightOffersSearch.get(searchParams);
      flightData = response.data;
      console.log(`✅ Found ${flightData.length} real flight offers`);
    } else {
      // Use mock data
      flightData = generateMockFlights(
        origin, 
        destination, 
        departureDate, 
        returnDate, 
        adults, 
        searchParams.currencyCode
      );
      console.log(`🎭 Generated ${flightData.length} mock flight offers`);
    }
    
    res.json(flightData);
    
  } catch (error) {
    console.error('Flight search error:', error);
    
    // Handle specific Amadeus API errors
    if (error.response) {
      const { status, data } = error.response;
      console.error('API Error Response:', data);
      
      if (status === 400) {
        return res.status(400).json({ 
          error: 'Invalid search parameters', 
          details: data.errors || 'Please check your search criteria'
        });
      } else if (status === 404) {
        return res.status(404).json({ 
          error: 'No flights found', 
          details: 'No flights available for the specified route and dates'
        });
      } else if (status === 429) {
        return res.status(429).json({ 
          error: 'Rate limit exceeded', 
          details: 'Too many requests. Please try again later.'
        });
      }
    }
    
    res.status(500).json({ 
      error: 'Flight search failed', 
      details: error.message || 'An unexpected error occurred'
    });
  }
});

// Search hotels
app.post('/api/hotels/search', async (req, res) => {
  try {
    const { cityCode, checkInDate, checkOutDate, adults, radius, radiusUnit, ratings, amenities } = req.body;
    
    // Validate required parameters
    if (!cityCode || !checkInDate || !checkOutDate) {
      return res.status(400).json({ error: 'Missing required parameters: cityCode, checkInDate, checkOutDate' });
    }

    console.log('Searching hotels for city:', cityCode);
    
    let hotelData;
    
    if (amadeus && !USE_MOCK_DATA) {
      // Use real Amadeus API
      // First get hotel list by city
      const hotelListParams = {
        cityCode: cityCode
      };
      
      if (radius) {
        hotelListParams.radius = radius;
        hotelListParams.radiusUnit = radiusUnit || 'KM';
      }
      
      const hotelListResponse = await amadeus.referenceData.locations.hotels.byCity.get(hotelListParams);
      
      if (hotelListResponse.data.length === 0) {
        return res.json([]);
      }
      
      console.log(`Found ${hotelListResponse.data.length} hotels in ${cityCode}`);
      
      // Get hotel offers for available hotels (limit to 50 for performance)
      const hotelIds = hotelListResponse.data.slice(0, 50).map(hotel => hotel.hotelId);
      
      const offersParams = {
        hotelIds: hotelIds.join(','),
        checkInDate: checkInDate,
        checkOutDate: checkOutDate,
        adults: adults || 1,
        currency: req.body.currency || 'USD'
      };
      
      if (ratings && ratings.length > 0) {
        offersParams.ratings = ratings.join(',');
      }
      
      if (amenities && amenities.length > 0) {
        offersParams.amenities = amenities.join(',');
      }
      
      const offersResponse = await amadeus.shopping.hotelOffersSearch.get(offersParams);
      hotelData = offersResponse.data;
      console.log(`✅ Found ${hotelData.length} real hotel offers`);
    } else {
      // Use mock data
      hotelData = generateMockHotels(cityCode, checkInDate, checkOutDate, adults || 1, req.body.currency || 'USD');
      console.log(`🎭 Generated ${hotelData.length} mock hotel offers`);
    }
    
    res.json(hotelData);
    
  } catch (error) {
    console.error('Hotel search error:', error);
    
    // Handle specific Amadeus API errors
    if (error.response) {
      const { status, data } = error.response;
      console.error('API Error Response:', data);
      
      if (status === 400) {
        return res.status(400).json({ 
          error: 'Invalid search parameters', 
          details: data.errors || 'Please check your search criteria'
        });
      } else if (status === 404) {
        return res.status(404).json({ 
          error: 'No hotels found', 
          details: 'No hotels available for the specified city and dates'
        });
      }
    }
    
    res.status(500).json({ 
      error: 'Hotel search failed', 
      details: error.message || 'An unexpected error occurred'
    });
  }
});

// Get seatmap for a flight
app.post('/api/flights/seatmap', async (req, res) => {
  try {
    const { flightOffer } = req.body;
    
    if (!flightOffer) {
      return res.status(400).json({ error: 'Flight offer is required' });
    }

    console.log('Fetching seatmap for flight:', flightOffer.id);
    
    // Try to get real seatmap data using flight offer pricing first
    try {
      // First, we need to price the flight offer to get a valid flight order ID
      const pricingResponse = await amadeus.shopping.flightOffers.pricing.post(
        JSON.stringify({
          data: {
            type: 'flight-offers-pricing',
            flightOffers: [flightOffer]
          }
        })
      );
      
      // Use the priced offer to get seatmap
      const seatmapResponse = await amadeus.shopping.seatMaps.get({
        'flight-orderId': pricingResponse.data.flightOffers[0].id
      });
      
      console.log('Real seatmap data retrieved');
      res.json(seatmapResponse.data);
      
    } catch (seatmapError) {
      console.log('Real seatmap not available, generating mock data');
      // If real seatmap fails, generate realistic mock data
      const mockSeatmap = generateMockSeatmap(flightOffer);
      res.json(mockSeatmap);
    }
    
  } catch (error) {
    console.error('Seatmap error:', error);
    
    // Generate mock seatmap as fallback
    const mockSeatmap = generateMockSeatmap(req.body.flightOffer);
    res.json(mockSeatmap);
  }
});

// Mock data generation functions for testing
function generateMockFlights(origin, destination, departureDate, returnDate, adults, currency = 'USD') {
  const airlineData = [
    { code: 'AA', name: 'American Airlines', aircraft: ['A320', 'B737', 'B777'] },
    { code: 'DL', name: 'Delta Air Lines', aircraft: ['A320', 'A350', 'B737'] },
    { code: 'UA', name: 'United Airlines', aircraft: ['B737', 'B777', 'B787'] },
    { code: 'BA', name: 'British Airways', aircraft: ['A320', 'A350', 'B777'] },
    { code: 'LH', name: 'Lufthansa', aircraft: ['A320', 'A330', 'A350'] },
    { code: 'AF', name: 'Air France', aircraft: ['A320', 'A350', 'B777'] },
    { code: 'EK', name: 'Emirates', aircraft: ['A380', 'B777', 'A350'] },
    { code: 'QR', name: 'Qatar Airways', aircraft: ['A350', 'B777', 'A380'] },
    { code: 'SQ', name: 'Singapore Airlines', aircraft: ['A350', 'A380', 'B777'] },
    { code: 'JL', name: 'Japan Airlines', aircraft: ['B787', 'B777', 'A350'] }
  ];
  
  const flights = [];
  const basePrice = currency === 'EUR' ? 400 : currency === 'GBP' ? 350 : 500;
  
  for (let i = 0; i < 8; i++) {
    const airlineInfo = airlineData[Math.floor(Math.random() * airlineData.length)];
    const carrier = airlineInfo.code;
    const aircraftType = airlineInfo.aircraft[Math.floor(Math.random() * airlineInfo.aircraft.length)];
    const flightNumber = Math.floor(Math.random() * 9000) + 1000;
    const price = Math.floor(Math.random() * 800) + basePrice;
    
    // Realistic flight times
    const outboundHour = 6 + i * 2;
    const outboundDeparture = new Date(departureDate + 'T' + String(outboundHour).padStart(2, '0') + ':' + String(Math.floor(Math.random() * 60)).padStart(2, '0') + ':00');
    const flightDuration = (3 + Math.random() * 12) * 60 * 60 * 1000; // 3-15 hours for international
    const outboundArrival = new Date(outboundDeparture.getTime() + flightDuration);
    
    const itineraries = [{
      duration: 'PT' + Math.floor(flightDuration / (1000 * 60)) + 'M',
      segments: [{
        departure: {
          iataCode: origin,
          terminal: Math.random() > 0.5 ? '1' : '2',
          at: outboundDeparture.toISOString()
        },
        arrival: {
          iataCode: destination,
          terminal: Math.random() > 0.5 ? '1' : '2',
          at: outboundArrival.toISOString()
        },
        carrierCode: carrier,
        number: flightNumber.toString(),
        aircraft: { code: aircraftType },
        operating: { carrierCode: carrier },
        duration: 'PT' + Math.floor(flightDuration / (1000 * 60)) + 'M',
        id: `${i}-outbound`,
        numberOfStops: Math.random() > 0.7 ? 1 : 0,
        blacklistedInEU: false
      }]
    }];
    
    // Add return flight if requested
    if (returnDate) {
      const returnHour = 8 + i * 2;
      const returnDeparture = new Date(returnDate + 'T' + String(returnHour).padStart(2, '0') + ':' + String(Math.floor(Math.random() * 60)).padStart(2, '0') + ':00');
      const returnArrival = new Date(returnDeparture.getTime() + flightDuration);
      
      itineraries.push({
        duration: 'PT' + Math.floor(flightDuration / (1000 * 60)) + 'M',
        segments: [{
          departure: {
            iataCode: destination,
            terminal: Math.random() > 0.5 ? '1' : '2',
            at: returnDeparture.toISOString()
          },
          arrival: {
            iataCode: origin,
            terminal: Math.random() > 0.5 ? '1' : '2',
            at: returnArrival.toISOString()
          },
          carrierCode: carrier,
          number: (flightNumber + 1).toString(),
          aircraft: { code: aircraftType },
          operating: { carrierCode: carrier },
          duration: 'PT' + Math.floor(flightDuration / (1000 * 60)) + 'M',
          id: `${i}-return`,
          numberOfStops: Math.random() > 0.7 ? 1 : 0,
          blacklistedInEU: false
        }]
      });
    }
    
    flights.push({
      type: 'flight-offer',
      id: `mock-flight-${i}`,
      source: 'GDS',
      instantTicketingRequired: false,
      nonHomogeneous: false,
      oneWay: !returnDate,
      lastTicketingDate: '2024-12-31',
      numberOfBookableSeats: Math.floor(Math.random() * 9) + 1,
      itineraries: itineraries,
      price: {
        currency: currency,
        total: price.toString(),
        base: (price * 0.85).toString(),
        fees: [{
          amount: (price * 0.15).toString(),
          type: 'SUPPLIER'
        }],
        grandTotal: price.toString()
      },
      pricingOptions: {
        fareType: ['PUBLISHED'],
        includedCheckedBagsOnly: true
      },
      validatingAirlineCodes: [carrier],
      travelerPricings: [{
        travelerId: '1',
        fareOption: 'STANDARD',
        travelerType: 'ADULT',
        price: {
          currency: currency,
          total: price.toString(),
          base: (price * 0.85).toString()
        }
      }]
    });
  }
  
  return flights;
}

function generateMockHotels(cityCode, checkInDate, checkOutDate, adults, currency = 'USD') {
  const hotelChains = [
    { name: 'Grand Hyatt', rating: 5, priceMultiplier: 2.5 },
    { name: 'Marriott', rating: 4, priceMultiplier: 1.8 },
    { name: 'Hilton', rating: 4, priceMultiplier: 1.7 },
    { name: 'Holiday Inn', rating: 3, priceMultiplier: 1.2 },
    { name: 'Best Western', rating: 3, priceMultiplier: 1.0 },
    { name: 'Boutique Hotel', rating: 4, priceMultiplier: 1.5 },
    { name: 'City Center Inn', rating: 3, priceMultiplier: 0.9 }
  ];
  
  const hotels = [];
  const basePrice = currency === 'EUR' ? 120 : currency === 'GBP' ? 100 : 150;
  
  hotelChains.forEach((chain, i) => {
    const nightlyRate = Math.floor(basePrice * chain.priceMultiplier * (0.8 + Math.random() * 0.4));
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    const totalPrice = nightlyRate * nights;
    
    hotels.push({
      type: 'hotel-offers',
      hotel: {
        type: 'hotel',
        hotelId: `MOCK${i}`,
        chainCode: chain.name.substring(0, 2).toUpperCase(),
        dupeId: `${i}`,
        name: `${chain.name} ${cityCode}`,
        rating: chain.rating.toString(),
        cityCode: cityCode,
        latitude: 40.7128 + (Math.random() - 0.5) * 0.2,
        longitude: -74.0060 + (Math.random() - 0.5) * 0.2,
        address: {
          lines: [`${Math.floor(Math.random() * 999) + 1} Main Street`],
          postalCode: `${Math.floor(Math.random() * 90000) + 10000}`,
          cityName: cityCode,
          countryCode: 'US'
        }
      },
      available: true,
      offers: [{
        type: 'offer',
        id: `offer-${i}`,
        checkInDate: checkInDate,
        checkOutDate: checkOutDate,
        rateCode: 'RAC',
        rateFamilyEstimated: { code: 'SRS', type: 'P' },
        room: {
          type: 'room',
          typeEstimated: {
            category: 'STANDARD_ROOM',
            beds: adults > 2 ? 2 : 1,
            bedType: adults > 2 ? 'DOUBLE' : 'KING'
          },
          description: {
            text: `${chain.rating === 5 ? 'Luxury' : chain.rating === 4 ? 'Deluxe' : 'Standard'} Room with ${adults > 2 ? 'Two Double Beds' : 'King Bed'}`
          }
        },
        guests: { adults: adults },
        price: {
          currency: currency,
          base: totalPrice.toString(),
          total: Math.floor(totalPrice * 1.15).toString(), // Including taxes
          variations: {
            average: { base: nightlyRate.toString() },
            changes: [{
              startDate: checkInDate,
              endDate: checkOutDate,
              base: nightlyRate.toString()
            }]
          }
        },
        policies: {
          paymentType: 'guarantee',
          cancellation: {
            type: chain.rating >= 4 ? 'FULL_STAY' : 'PARTIAL'
          }
        },
        self: `https://api.amadeus.com/v3/shopping/hotel-offers/offer-${i}`
      }],
      self: `https://api.amadeus.com/v3/shopping/hotel-offers?hotelIds=MOCK${i}`
    });
  });
  
  return hotels;
}

// Generate mock seatmap data
function generateMockSeatmap(flightOffer) {
  const segments = flightOffer.itineraries[0].segments;
  const seatmaps = [];
  
  segments.forEach((segment, segmentIndex) => {
    const aircraft = segment.aircraft?.code || 'A320';
    const rows = aircraft === 'A380' ? 60 : aircraft === 'B777' ? 45 : 30;
    const seatsPerRow = aircraft === 'A380' ? 10 : 6;
    
    const seatmap = {
      type: 'seatmap',
      flightOfferId: flightOffer.id,
      segmentId: segment.id,
      carrierCode: segment.carrierCode,
      number: segment.number,
      aircraft: { code: aircraft },
      departure: segment.departure,
      arrival: segment.arrival,
      decks: [{
        deckType: 'MAIN',
        deckConfiguration: {
          width: seatsPerRow,
          length: rows
        },
        facilities: [],
        seats: []
      }]
    };
    
    // Generate seats
    const seatLetters = seatsPerRow === 10 ? ['A','B','C','D','E','F','G','H','J','K'] : ['A','B','C','D','E','F'];
    
    for (let row = 1; row <= rows; row++) {
      seatLetters.forEach((letter, letterIndex) => {
        const isWindow = letterIndex === 0 || letterIndex === seatLetters.length - 1;
        const isAisle = letterIndex === 2 || letterIndex === 3;
        const isBusinessClass = row <= 5;
        const isPremiumEconomy = row > 5 && row <= 10;
        
        // Randomly make some seats occupied
        const isOccupied = Math.random() < 0.3;
        
        let price = 0;
        let cabin = 'ECONOMY';
        
        if (isBusinessClass) {
          cabin = 'BUSINESS';
          price = Math.floor(Math.random() * 200) + 300;
        } else if (isPremiumEconomy) {
          cabin = 'PREMIUM_ECONOMY';
          price = Math.floor(Math.random() * 100) + 150;
        } else {
          price = Math.floor(Math.random() * 80) + 20;
        }
        
        // Add extra cost for window/aisle seats
        if (isWindow) price += 15;
        if (isAisle) price += 10;
        
        const seat = {
          number: `${row}${letter}`,
          characteristicsCodes: [
            ...(isWindow ? ['W'] : []),
            ...(isAisle ? ['A'] : []),
            ...(isBusinessClass ? ['LF'] : []),
            ...(isPremiumEconomy ? ['E+'] : [])
          ],
          travelerPricing: [{
            travelerId: '1',
            seatAvailabilityStatus: isOccupied ? 'OCCUPIED' : 'AVAILABLE',
            price: {
              currency: flightOffer.price.currency,
              total: price.toString(),
              base: price.toString()
            }
          }],
          coordinates: {
            x: letterIndex + 1,
            y: row
          },
          cabin: cabin
        };
        
        seatmap.decks[0].seats.push(seat);
      });
    }
    
    seatmaps.push(seatmap);
  });
  
  return seatmaps;
}

// Create flight order (booking simulation)
app.post('/api/flights/book', async (req, res) => {
  try {
    const { flightOffer, traveler, selectedSeats } = req.body;
    
    // Price confirmation before booking
    console.log('Confirming flight pricing for booking');
    
    let pricingResponse;
    
    if (amadeus && !USE_MOCK_DATA) {
      // Use real Amadeus API for pricing
      pricingResponse = await amadeus.shopping.flightOffers.pricing.post(
        JSON.stringify({
          data: {
            type: 'flight-offers-pricing',
            flightOffers: [flightOffer]
          }
        })
      );
      console.log('✅ Real flight pricing confirmed');
    } else {
      // Mock pricing response
      pricingResponse = {
        data: {
          flightOffers: [flightOffer]
        }
      };
      console.log('🎭 Mock flight pricing confirmed');
    }
    
    // Calculate total price including seat fees
    let totalSeatPrice = 0;
    if (selectedSeats && selectedSeats.length > 0) {
      totalSeatPrice = selectedSeats.reduce((sum, seat) => {
        return sum + parseFloat(seat.price || 0);
      }, 0);
    }
    
    const basePrice = parseFloat(pricingResponse.data.flightOffers[0].price.total);
    const totalPrice = basePrice + totalSeatPrice;
    
    // In a real application, you would create the actual booking here
    // For demo purposes, we'll simulate a successful booking
    const bookingReference = 'AM' + Math.random().toString(36).substr(2, 6).toUpperCase();
    
    res.json({
      success: true,
      bookingReference: bookingReference,
      pricedOffer: pricingResponse.data.flightOffers[0],
      selectedSeats: selectedSeats || [],
      totalPrice: totalPrice.toFixed(2),
      seatPrice: totalSeatPrice.toFixed(2),
      message: 'Flight booking simulated successfully'
    });
  } catch (error) {
    console.error('Flight booking error:', error);
    res.status(500).json({ error: 'Failed to book flight' });
  }
});

// Book hotel (simulation)
app.post('/api/hotels/book', async (req, res) => {
  try {
    const { hotelOffer, guest } = req.body;
    
    // In a real application, you would create the actual hotel booking here
    // For demo purposes, we'll simulate a successful booking
    const bookingReference = 'HT' + Math.random().toString(36).substr(2, 6).toUpperCase();
    
    res.json({
      success: true,
      bookingReference: bookingReference,
      hotelOffer: hotelOffer,
      message: 'Hotel booking simulated successfully'
    });
  } catch (error) {
    console.error('Hotel booking error:', error);
    res.status(500).json({ error: 'Failed to book hotel' });
  }
});

// HTTPS Configuration
const useHTTPS = process.env.USE_HTTPS === 'true';
const httpsPort = process.env.HTTPS_PORT || 443;
const httpPort = process.env.HTTP_PORT || port;

if (useHTTPS) {
  try {
    // SSL Certificate paths
    const sslKeyPath = process.env.SSL_KEY_PATH || './ssl/private.key';
    const sslCertPath = process.env.SSL_CERT_PATH || './ssl/certificate.crt';
    const sslCaPath = process.env.SSL_CA_PATH || './ssl/ca_bundle.crt';

    // Check if SSL files exist
    if (fs.existsSync(sslKeyPath) && fs.existsSync(sslCertPath)) {
      const httpsOptions = {
        key: fs.readFileSync(sslKeyPath),
        cert: fs.readFileSync(sslCertPath)
      };

      // Add CA bundle if it exists (for some SSL providers)
      if (fs.existsSync(sslCaPath)) {
        httpsOptions.ca = fs.readFileSync(sslCaPath);
      }

      // Create HTTPS server
      const httpsServer = https.createServer(httpsOptions, app);
      
      httpsServer.listen(httpsPort, () => {
        console.log(`🔒 HTTPS Travel booking server running on port ${httpsPort}`);
        console.log(`🌐 Open https://localhost:${httpsPort} to access the application`);
        console.log(`🔐 SSL/TLS encryption enabled`);
      });

      // Optional: Redirect HTTP to HTTPS
      if (process.env.REDIRECT_HTTP === 'true') {
        const httpApp = express();
        httpApp.use((req, res) => {
          const host = req.headers.host.replace(/:\d+$/, ''); // Remove port
          const httpsUrl = `https://${host}${httpsPort !== 443 ? ':' + httpsPort : ''}${req.url}`;
          res.redirect(301, httpsUrl);
        });
        
        httpApp.listen(httpPort, () => {
          console.log(`↗️  HTTP redirect server running on port ${httpPort} (redirecting to HTTPS)`);
        });
      }

    } else {
      console.error('❌ SSL certificate files not found. Please check SSL_KEY_PATH and SSL_CERT_PATH');
      console.log('📝 Falling back to HTTP mode...');
      startHttpServer();
    }
  } catch (error) {
    console.error('❌ HTTPS setup failed:', error.message);
    console.log('📝 Falling back to HTTP mode...');
    startHttpServer();
  }
} else {
  startHttpServer();
}

function startHttpServer() {
  const httpServer = http.createServer(app);
  httpServer.listen(httpPort, () => {
    console.log(`🌐 HTTP Travel booking server running on port ${httpPort}`);
    console.log(`🔗 Open http://localhost:${httpPort} to access the application`);
    console.log(`⚠️  Note: Use HTTPS in production for secure transactions`);
  });
}