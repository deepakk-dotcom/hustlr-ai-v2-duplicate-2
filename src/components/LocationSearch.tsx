import { useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MapPin, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface LocationResult {
  display_name: string;
  lat: string;
  lon: string;
  address: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
}

interface LocationSearchProps {
  value: {
    city: string;
    state: string;
    latitude?: number;
    longitude?: number;
  };
  onChange: (location: {
    city: string;
    state: string;
    latitude?: number;
    longitude?: number;
  }) => void;
  required?: boolean;
}

export const LocationSearch = ({ value, onChange, required }: LocationSearchProps) => {
  const [searchQuery, setSearchQuery] = useState(value.city || "");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string>(
    value.city && value.state ? `${value.city}, ${value.state}` : ""
  );
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout>();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchLocations = async (query: string) => {
    if (!query || query.length < 3) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `q=${encodeURIComponent(query)}&` +
        `countrycodes=in&` +
        `format=json&` +
        `addressdetails=1&` +
        `limit=8`,
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        // Filter to only show cities/towns/villages
        const filteredResults = data.filter((item: LocationResult) => 
          item.address.city || item.address.town || item.address.village
        );
        setResults(filteredResults);
        setShowDropdown(true);
      }
    } catch (error) {
      console.error("Location search error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (query: string) => {
    setSearchQuery(query);
    setSelectedLocation("");
    
    // Clear any pending debounce
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Debounce the search
    debounceTimer.current = setTimeout(() => {
      searchLocations(query);
    }, 500);
  };

  const handleSelectLocation = (location: LocationResult) => {
    const city = location.address.city || location.address.town || location.address.village || "";
    const state = location.address.state || "";
    const displayText = `${city}, ${state}`;
    
    setSelectedLocation(displayText);
    setSearchQuery(displayText);
    setShowDropdown(false);
    setResults([]);

    onChange({
      city,
      state,
      latitude: parseFloat(location.lat),
      longitude: parseFloat(location.lon),
    });
  };

  const handleClear = () => {
    setSearchQuery("");
    setSelectedLocation("");
    setResults([]);
    onChange({ city: "", state: "" });
  };

  return (
    <div className="space-y-2 relative" ref={dropdownRef}>
      <Label htmlFor="location">Current Location {required && "*"}</Label>
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id="location"
          type="text"
          value={searchQuery}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Search your city (India only)..."
          className="pl-10 pr-10"
          required={required}
          autoComplete="off"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
        )}
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {results.map((location, index) => {
            const city = location.address.city || location.address.town || location.address.village;
            const state = location.address.state;
            return (
              <button
                key={index}
                type="button"
                onClick={() => handleSelectLocation(location)}
                className="w-full px-4 py-3 text-left hover:bg-accent transition-colors flex items-start gap-3 border-b border-border last:border-b-0"
              >
                <MapPin className="h-4 w-4 text-primary mt-1 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-foreground truncate">
                    {city}
                  </div>
                  <div className="text-sm text-muted-foreground truncate">
                    {state}, India
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedLocation && (
        <div className="flex items-center gap-2 text-sm text-success">
          <MapPin className="h-4 w-4" />
          <span>Selected: {selectedLocation}</span>
        </div>
      )}

      <p className="text-xs text-muted-foreground mt-1">
        💡 Tip: Search your city (India only) for more accurate job matches.
      </p>
    </div>
  );
};
