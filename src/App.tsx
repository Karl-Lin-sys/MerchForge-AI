import React, { useState } from 'react';
import { UploadArea } from './components/UploadArea';
import { MockupCanvas } from './components/MockupCanvas';
import { MockupSuggestion, analyzeLogoAndSuggestMockups, generateMockupImage } from './lib/gemini';
import { Layers } from 'lucide-react';

interface MockupItem extends MockupSuggestion {
  baseImageUrl: string;
}

export default function App() {
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mockups, setMockups] = useState<MockupItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async (dataUrl: string) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY environment variable is not set. Please configure it in your secrets.");
      }

      setIsProcessing(true);
      setError(null);
      setLogoDataUrl(dataUrl);

      // 1. Analyze logo to get suggestions
      const suggestions = await analyzeLogoAndSuggestMockups(dataUrl);
      
      // 2. Generate images for each suggestion
      const completeMockups: MockupItem[] = [];
      
      for (const suggestion of suggestions) {
        try {
          const imageUrl = await generateMockupImage(suggestion.imagePrompt);
          completeMockups.push({
            ...suggestion,
            baseImageUrl: imageUrl
          });
        } catch (imgError) {
          console.error(`Failed to generate image for ${suggestion.itemName}:`, imgError);
          // Continue with available mockups if one fails
        }
      }

      if (completeMockups.length === 0) {
        throw new Error("Failed to generate any product mockups. Please try a different logo or check your API key.");
      }

      setMockups(completeMockups);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unknown error occurred");
      setLogoDataUrl(null); // Reset on error so they can try again
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setLogoDataUrl(null);
    setMockups([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f4] text-[#0a0a0a] font-sans selection:bg-black selection:text-white pb-24">
      <header className="px-8 py-6 flex items-center justify-between border-b border-neutral-200 bg-white sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-black text-white p-2 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">MerchForge AI</h1>
        </div>
        {logoDataUrl && (
          <button 
            onClick={reset}
            className="text-sm font-semibold uppercase tracking-widest text-neutral-500 hover:text-black transition-colors"
          >
            Start Over
          </button>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-8 pt-16">
        {!logoDataUrl ? (
          <div className="text-center max-w-3xl mx-auto mt-12 mb-16">
            <h2 className="text-6xl font-bold tracking-tight mb-6 leading-tight">
              On-demand merch mockups.
            </h2>
            <p className="text-xl text-neutral-500 mb-12">
              Upload your logo. Our AI analyzes your brand, selects the perfect products, 
              and generates photorealistic mockup scenes instantly.
            </p>
            
            {error && (
              <div className="bg-red-50 text-red-700 p-4 rounded-xl mb-8 border border-red-200">
                {error}
              </div>
            )}
            
            <UploadArea onUpload={handleUpload} isLoading={isProcessing} />
          </div>
        ) : (
          <div className="w-full">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
              <div>
                <h2 className="text-4xl font-bold tracking-tight mb-2">Your Mockups</h2>
                <p className="text-neutral-500 max-w-xl text-lg">
                  Click any logo on the mockups to reposition, scale, or rotate it. 
                  When you're happy, export the high-res result.
                </p>
              </div>
              <div className="text-sm font-medium bg-white px-4 py-2 border border-neutral-200 rounded-full flex items-center gap-2 max-w-max">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
                {isProcessing ? 'Generating...' : 'AI Generated'}
              </div>
            </div>

            {isProcessing && mockups.length === 0 ? (
              <div className="text-center py-24 bg-white rounded-3xl border border-neutral-200 shadow-sm">
                <div className="w-12 h-12 border-4 border-neutral-200 border-t-black rounded-full animate-spin mx-auto mb-6" />
                <h3 className="text-2xl font-semibold mb-3">Crafting your mockups</h3>
                <p className="text-neutral-500 max-w-md mx-auto text-lg leading-relaxed">
                  Our AI is currently determining the best products for your brand and rendering pristine photorealistic environments. This takes about 15-20 seconds.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-10">
                {mockups.map((mockup, idx) => (
                  <div key={idx} className="flex justify-center w-full">
                    <MockupCanvas
                      baseImageUrl={mockup.baseImageUrl}
                      logoUrl={logoDataUrl}
                      itemName={mockup.itemName}
                      initialPlacement={mockup.placement}
                    />
                  </div>
                ))}
                
                {isProcessing && mockups.length > 0 && (
                   <div className="flex flex-col items-center justify-center p-12 bg-white/50 border border-neutral-200 border-dashed rounded-3xl min-h-[400px]">
                     <div className="w-8 h-8 border-4 border-neutral-200 border-t-black rounded-full animate-spin mb-4" />
                     <p className="font-medium text-neutral-600">Generating next mockup...</p>
                   </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
