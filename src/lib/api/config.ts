/* API Configuration - Initialize OpenAPI client */
import { OpenAPI } from './generated/core/OpenAPI';

// Get base URL from environment variable
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://edutalks-backend.lemonfield-c795bfef.centralindia.azurecontainerapps.io';

// Configure OpenAPI client
export function configureApiClient() {
    OpenAPI.BASE = API_BASE_URL;
    OpenAPI.WITH_CREDENTIALS = true;
    OpenAPI.CREDENTIALS = 'include';

    // Set up token resolver to get auth token from localStorage
    OpenAPI.TOKEN = async () => {
        try {
            // Try to get token from localStorage
            const token = localStorage.getItem('authToken') || localStorage.getItem('token');
            return token || '';
        } catch (error) {
            console.error('Error retrieving auth token:', error);
            return '';
        }
    };

    // Set up default headers
    OpenAPI.HEADERS = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    };
}

// Initialize on module load
configureApiClient();

export { OpenAPI };
