/**
 * FRED API Service - Fetches economic data from Federal Reserve Economic Data (FRED)
 * Free API from St. Louis Federal Reserve
 * Documentation: https://fred.stlouisfed.org/docs/api/fred/
 */

interface FredObservation {
  date: string;
  value: string;
}

interface FredApiResponse {
  observations: FredObservation[];
}

interface FredMetric {
  value: number;
  date: string;
  changePercent: number;
}

/**
 * Fetch the latest observation from a FRED series
 * @param seriesId - FRED series ID (e.g., 'GFDEGDQ188S')
 * @returns Latest value and metadata
 */
async function fetchFredSeries(seriesId: string): Promise<FredMetric | null> {
  try {
    // FRED API key from environment
    const apiKey = process.env.FRED_API_KEY;
    
    if (!apiKey) {
      console.error('FRED_API_KEY not set in environment');
      return null;
    }
    
    // FRED API endpoint - requires API key
    const url = `https://api.stlouisfed.org/fred/series/observations?series_id=${seriesId}&api_key=${apiKey}&file_type=json&sort_order=desc&limit=10`;
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      console.error(`FRED API error for ${seriesId}: ${response.status}`);
      return null;
    }

    const data: FredApiResponse = await response.json();
    
    if (!data.observations || data.observations.length === 0) {
      console.error(`No observations returned for FRED series ${seriesId}`);
      return null;
    }

    // Get the latest two valid observations (for calculating change)
    const validObservations = data.observations
      .filter(obs => obs.value !== '.' && obs.value !== null)
      .slice(0, 2);

    if (validObservations.length === 0) {
      console.error(`No valid observations for FRED series ${seriesId}`);
      return null;
    }

    const latest = validObservations[0];
    const latestValue = parseFloat(latest.value);

    // Calculate percentage change if we have a previous value
    let changePercent = 0;
    if (validObservations.length >= 2) {
      const previous = validObservations[1];
      const previousValue = parseFloat(previous.value);
      if (previousValue !== 0) {
        changePercent = ((latestValue - previousValue) / previousValue) * 100;
      }
    }

    return {
      value: latestValue,
      date: latest.date,
      changePercent,
    };
  } catch (error) {
    console.error(`Error fetching FRED series ${seriesId}:`, error);
    return null;
  }
}

/**
 * Fetch US Debt-to-GDP ratio (quarterly data)
 * Series: GFDEGDQ188S - Federal Debt: Total Public Debt as Percent of Gross Domestic Product
 */
export async function fetchDebtToGDP(): Promise<FredMetric | null> {
  return fetchFredSeries('GFDEGDQ188S');
}

/**
 * Fetch US Fiscal Deficit as % of GDP (annual data)
 * Series: FYFSGDA188S - Federal Surplus or Deficit [-] as Percent of Gross Domestic Product
 */
export async function fetchFiscalDeficit(): Promise<FredMetric | null> {
  return fetchFredSeries('FYFSGDA188S');
}
