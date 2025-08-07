import { useState, useEffect } from 'react'
import { useKV } from '@github/spark/hooks'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Upload, FileText, Brain, TrendingUp, AlertTriangle, CheckCircle, History } from '@phosphor-icons/react'
import { toast, Toaster } from 'sonner'
import * as pdfjsLib from 'pdfjs-dist'

// Set up PDF.js worker with multiple fallback options
try {
  // Try modern worker setup first
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.js',
    import.meta.url
  ).toString()
} catch (error) {
  // Fallback to CDN worker
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
}

interface AnalysisResult {
  id: string
  fileName: string
  timestamp: number
  overallScore: number
  scores: {
    market: number
    product: number
    team: number
    business: number
    gtm: number
    competition: number
    vision: number
    funding: number
    redFlags: number
  }
  insights: {
    market: string
    product: string
    team: string
    business: string
    gtm: string
    competition: string
    vision: string
    funding: string
    redFlags: string
  }
  summary: string
  recommendations: string[]
}

function App() {
  const [analyses, setAnalyses] = useKV<AnalysisResult[]>('vc-analyses', [])
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [extractedText, setExtractedText] = useState<string>('')
  const [isDragOver, setIsDragOver] = useState(false)
  const [pdfWorkerStatus, setPdfWorkerStatus] = useState<'checking' | 'ready' | 'error'>('checking')

  // Check PDF.js worker status on component mount
  useEffect(() => {
    const checkPdfWorker = async () => {
      try {
        // Test PDF.js setup with a minimal PDF
        const testPdf = new Uint8Array([
          0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A, 0x25, 0xC7, 0xEC, 0x8F, 0xA2, 0x0A,
          0x34, 0x20, 0x30, 0x20, 0x6F, 0x62, 0x6A, 0x0A, 0x3C, 0x3C, 0x0A, 0x2F, 0x54, 0x79, 0x70,
          0x65, 0x20, 0x2F, 0x43, 0x61, 0x74, 0x61, 0x6C, 0x6F, 0x67, 0x0A, 0x2F, 0x50, 0x61, 0x67,
          0x65, 0x73, 0x20, 0x33, 0x20, 0x30, 0x20, 0x52, 0x0A, 0x3E, 0x3E, 0x0A, 0x65, 0x6E, 0x64,
          0x6F, 0x62, 0x6A, 0x0A, 0x33, 0x20, 0x30, 0x20, 0x6F, 0x62, 0x6A, 0x0A, 0x3C, 0x3C, 0x0A,
          0x2F, 0x54, 0x79, 0x70, 0x65, 0x20, 0x2F, 0x50, 0x61, 0x67, 0x65, 0x73, 0x0A, 0x2F, 0x43,
          0x6F, 0x75, 0x6E, 0x74, 0x20, 0x31, 0x0A, 0x2F, 0x4B, 0x69, 0x64, 0x73, 0x20, 0x5B, 0x32,
          0x20, 0x30, 0x20, 0x52, 0x5D, 0x0A, 0x3E, 0x3E, 0x0A, 0x65, 0x6E, 0x64, 0x6F, 0x62, 0x6A,
          0x0A, 0x32, 0x20, 0x30, 0x20, 0x6F, 0x62, 0x6A, 0x0A, 0x3C, 0x3C, 0x0A, 0x2F, 0x54, 0x79,
          0x70, 0x65, 0x20, 0x2F, 0x50, 0x61, 0x67, 0x65, 0x0A, 0x2F, 0x50, 0x61, 0x72, 0x65, 0x6E,
          0x74, 0x20, 0x33, 0x20, 0x30, 0x20, 0x52, 0x0A, 0x2F, 0x52, 0x65, 0x73, 0x6F, 0x75, 0x72,
          0x63, 0x65, 0x73, 0x20, 0x3C, 0x3C, 0x3E, 0x3E, 0x0A, 0x2F, 0x4D, 0x65, 0x64, 0x69, 0x61,
          0x42, 0x6F, 0x78, 0x20, 0x5B, 0x30, 0x20, 0x30, 0x20, 0x36, 0x31, 0x32, 0x20, 0x37, 0x39,
          0x32, 0x5D, 0x0A, 0x3E, 0x3E, 0x0A, 0x65, 0x6E, 0x64, 0x6F, 0x62, 0x6A, 0x0A, 0x78, 0x72,
          0x65, 0x66, 0x0A, 0x30, 0x20, 0x35, 0x0A, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30,
          0x30, 0x30, 0x20, 0x36, 0x35, 0x35, 0x33, 0x35, 0x20, 0x66, 0x20, 0x0A, 0x30, 0x30, 0x30,
          0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x39, 0x20, 0x30, 0x30, 0x30, 0x30, 0x30, 0x20, 0x6E,
          0x20, 0x0A, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x31, 0x38, 0x37, 0x20, 0x30, 0x30,
          0x30, 0x30, 0x30, 0x20, 0x6E, 0x20, 0x0A, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30,
          0x37, 0x34, 0x20, 0x30, 0x30, 0x30, 0x30, 0x30, 0x20, 0x6E, 0x20, 0x0A, 0x30, 0x30, 0x30,
          0x30, 0x30, 0x30, 0x30, 0x30, 0x31, 0x32, 0x35, 0x20, 0x30, 0x30, 0x30, 0x30, 0x30, 0x20,
          0x6E, 0x20, 0x0A, 0x74, 0x72, 0x61, 0x69, 0x6C, 0x65, 0x72, 0x0A, 0x3C, 0x3C, 0x0A, 0x2F,
          0x53, 0x69, 0x7A, 0x65, 0x20, 0x35, 0x0A, 0x2F, 0x52, 0x6F, 0x6F, 0x74, 0x20, 0x34, 0x20,
          0x30, 0x20, 0x52, 0x0A, 0x3E, 0x3E, 0x0A, 0x73, 0x74, 0x61, 0x72, 0x74, 0x78, 0x72, 0x65,
          0x66, 0x0A, 0x32, 0x39, 0x33, 0x0A, 0x25, 0x25, 0x45, 0x4F, 0x46
        ])
        
        const loadingTask = pdfjsLib.getDocument({ data: testPdf })
        const pdf = await loadingTask.promise
        pdf.destroy()
        
        setPdfWorkerStatus('ready')
        console.log('PDF.js worker is ready')
      } catch (error) {
        console.error('PDF.js worker test failed:', error)
        setPdfWorkerStatus('error')
      }
    }
    
    checkPdfWorker()
  }, [])

  const attemptFallbackExtraction = async (file: File): Promise<string> => {
    // Fallback method: try with basic configuration
    console.log('Attempting fallback extraction method...')
    
    try {
      const arrayBuffer = await file.arrayBuffer()
      
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        useSystemFonts: false,
        disableFontFace: true,
        isEvalSupported: false,
        disableAutoFetch: true,
        disableStream: true,
        verbosity: 0
      })
      
      const pdf = await loadingTask.promise
      let text = ''
      
      for (let i = 1; i <= Math.min(pdf.numPages, 5); i++) { // Limit to first 5 pages for fallback
        try {
          const page = await pdf.getPage(i)
          const content = await page.getTextContent({ 
            includeMarkedContent: false,
            disableCombineTextItems: true,
            normalizeWhitespace: false
          })
          
          const pageText = content.items
            .map((item: any) => item.str || '')
            .filter(str => str.trim())
            .join(' ')
          
          if (pageText.trim()) {
            text += pageText + '\n\n'
          }
          
          page.cleanup()
        } catch (pageError) {
          console.warn(`Fallback: Failed on page ${i}:`, pageError)
        }
      }
      
      pdf.destroy()
      return text.trim()
    } catch (error) {
      console.error('Fallback extraction also failed:', error)
      throw error
    }
  }

  const resetAnalysis = () => {
    setCurrentAnalysis(null)
    setUploadedFile(null)
    setExtractedText('')
    setProgress(0)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    
    const files = Array.from(e.dataTransfer.files)
    const pdfFile = files.find(file => file.type === 'application/pdf')
    
    if (pdfFile) {
      handleFileUpload(pdfFile)
    } else if (files.length > 0) {
      toast.error('Please drop a PDF file')
    }
  }

  const handleFileUpload = async (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB')
      return
    }

    setUploadedFile(file)
    toast.info('Extracting text from PDF...')
    
    try {
      console.log('Starting PDF extraction for:', file.name, 'Size:', file.size)
      
      // Convert file to ArrayBuffer for PDF.js
      const arrayBuffer = await file.arrayBuffer()
      console.log('ArrayBuffer created, size:', arrayBuffer.byteLength)
      
      // Create loading task with enhanced configuration
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        useSystemFonts: true,
        disableFontFace: false,
        isEvalSupported: false,
        disableAutoFetch: false,
        disableStream: false,
        cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/standard_fonts/',
        verbosity: 1 // Reduce console noise
      })
      
      console.log('Loading task created, waiting for PDF...')
      
      // Load the PDF document with timeout
      const pdf = await Promise.race([
        loadingTask.promise,
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('PDF loading timeout')), 30000)
        )
      ]) as any
      
      console.log('PDF loaded successfully. Pages:', pdf.numPages)
      
      let extractedText = ''
      let successfulPages = 0
      const failedPages: number[] = []
      
      // Extract text from each page with individual error handling
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        try {
          console.log(`Processing page ${pageNum}/${pdf.numPages}`)
          
          const page = await pdf.getPage(pageNum)
          const textContent = await page.getTextContent({
            includeMarkedContent: false,
            disableCombineTextItems: false,
            normalizeWhitespace: true
          })
          
          if (textContent && textContent.items && textContent.items.length > 0) {
            // Combine all text items from the page with better spacing
            const pageText = textContent.items
              .filter((item: any) => item.str && item.str.trim())
              .map((item: any) => item.str.trim())
              .join(' ')
              .replace(/\s+/g, ' ') // Normalize whitespace
              .trim()
            
            if (pageText.length > 0) {
              extractedText += pageText + '\n\n'
              successfulPages++
              console.log(`Page ${pageNum}: extracted ${pageText.length} characters`)
            } else {
              console.log(`Page ${pageNum}: no text content found`)
            }
          } else {
            console.log(`Page ${pageNum}: no text items found`)
          }
          
          // Clean up page resources
          page.cleanup()
        } catch (pageError) {
          console.warn(`Failed to extract text from page ${pageNum}:`, pageError)
          failedPages.push(pageNum)
          // Continue with other pages
        }
      }
      
      // Clean up PDF resources
      pdf.destroy()
      
      console.log(`Extraction complete. Total characters: ${extractedText.length}`)
      console.log(`Successful pages: ${successfulPages}/${pdf.numPages}`)
      if (failedPages.length > 0) {
        console.log('Failed pages:', failedPages)
      }
      
      if (extractedText.trim().length === 0) {
        console.log('Primary extraction failed, trying fallback method...')
        
        try {
          const fallbackText = await attemptFallbackExtraction(file)
          if (fallbackText.length > 0) {
            setExtractedText(fallbackText)
            toast.warning('Successfully extracted text using fallback method. Some formatting may be lost.')
            return
          }
        } catch (fallbackError) {
          console.error('Fallback extraction failed:', fallbackError)
        }
        
        let detailedError = 'No readable text found in PDF.'
        if (failedPages.length === pdf.numPages) {
          detailedError += ' All pages failed to process.'
        } else if (pdf.numPages === 0) {
          detailedError += ' PDF appears to have no pages.'
        } else {
          detailedError += ' The file might be image-based, scanned, or protected.'
        }
        
        toast.error(detailedError)
        setUploadedFile(null)
        return
      }
      
      // Show appropriate success/warning message
      if (failedPages.length > 0) {
        toast.warning(`Extracted text from ${successfulPages} of ${pdf.numPages} pages. ${failedPages.length} pages failed.`)
      } else {
        toast.success(`Successfully extracted text from all ${pdf.numPages} pages`)
      }
      
      setExtractedText(extractedText.trim())
      
    } catch (error) {
      console.error('PDF parsing error details:', {
        error,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        errorStack: error instanceof Error ? error.stack : undefined,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type
      })
      
      let errorMessage = 'Failed to extract text from PDF.'
      
      // Provide more specific error messages based on error details
      if (error instanceof Error) {
        const errMsg = error.message.toLowerCase()
        
        if (errMsg.includes('invalid pdf') || errMsg.includes('invalid stream') || errMsg.includes('corrupted')) {
          errorMessage = 'Invalid PDF file format. The file may be corrupted or not a valid PDF.'
        } else if (errMsg.includes('password') || errMsg.includes('encrypted')) {
          errorMessage = 'PDF is password protected or encrypted. Please provide an unprotected file.'
        } else if (errMsg.includes('timeout')) {
          errorMessage = 'PDF processing timed out. The file may be too complex or corrupted.'
        } else if (errMsg.includes('worker') || errMsg.includes('network')) {
          errorMessage = 'PDF processing service error. Please try again or try a different file.'
        } else if (errMsg.includes('memory') || errMsg.includes('size')) {
          errorMessage = 'PDF file is too large or complex to process. Try a smaller file.'
        } else if (errMsg.includes('setting up fake worker')) {
          errorMessage = 'PDF processing system is not properly initialized. Please refresh the page.'
        } else {
          errorMessage = `PDF processing failed: ${error.message.substring(0, 100)}`
        }
      }
      
      // Try fallback extraction as last resort
      if (!extractedText || extractedText.trim().length === 0) {
        try {
          console.log('Attempting emergency fallback extraction...')
          const fallbackText = await attemptFallbackExtraction(file)
          if (fallbackText.length > 0) {
            setExtractedText(fallbackText)
            toast.warning('Text extracted using emergency fallback method. Quality may be reduced.')
            return
          }
        } catch (fallbackError) {
          console.error('Emergency fallback also failed:', fallbackError)
        }
      }
      
      toast.error(errorMessage)
      setUploadedFile(null)
      setExtractedText('')
    }
  }

  const analyzeDocument = async () => {
    if (!extractedText || !uploadedFile) return

    setIsAnalyzing(true)
    setProgress(0)

    try {
      // Simulate analysis progress
      for (let i = 0; i <= 100; i += 10) {
        setProgress(i)
        await new Promise(resolve => setTimeout(resolve, 200))
      }

      // Create analysis prompt
      const prompt = spark.llmPrompt`
        Analyze this startup project brief according to VC evaluation criteria. Rate each category from 1-10 and provide specific insights.

        Document text: ${extractedText}

        Evaluate these 9 categories:
        1. Market (size, growth, customer pain)
        2. Product & Technology (solution fit, maturity, defensibility)
        3. Team (founder fit, commitment)
        4. Business Model & Traction (monetization, early results)
        5. Go-To-Market Strategy
        6. Competition
        7. Vision & Roadmap
        8. Funding Ask & Use of Funds
        9. Red Flags (inverse scoring - higher means fewer red flags)

        Return JSON with:
        - scores: object with numeric scores 1-10 for each category
        - insights: object with detailed analysis for each category
        - summary: overall investment thesis (2-3 sentences)
        - recommendations: array of 3-5 specific actionable recommendations
      `

      const analysisResult = await spark.llm(prompt, 'gpt-4o', true)
      const parsedResult = JSON.parse(analysisResult)

      // Calculate overall score
      const scoreValues = Object.values(parsedResult.scores) as number[]
      const overallScore = Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length * 10) / 10

      const analysis: AnalysisResult = {
        id: Date.now().toString(),
        fileName: uploadedFile.name,
        timestamp: Date.now(),
        overallScore,
        scores: parsedResult.scores,
        insights: parsedResult.insights,
        summary: parsedResult.summary,
        recommendations: parsedResult.recommendations
      }

      setCurrentAnalysis(analysis)
      setAnalyses(prev => [analysis, ...prev])
      toast.success('Analysis completed successfully')

    } catch (error) {
      toast.error('Analysis failed. Please try again.')
      console.error('Analysis error:', error)
    } finally {
      setIsAnalyzing(false)
      setProgress(0)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'bg-green-500'
    if (score >= 6) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getScoreBadgeVariant = (score: number): "default" | "secondary" | "destructive" | "outline" => {
    if (score >= 8) return 'default'
    if (score >= 6) return 'secondary'
    return 'destructive'
  }

  return (
    <>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-6xl">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-foreground mb-2">VC Brief Analyzer</h1>
            <p className="text-muted-foreground text-lg">AI-powered investability scoring for startup project briefs</p>
          </div>

          <Tabs defaultValue="analyze" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="analyze" className="flex items-center gap-2">
                <Brain size={18} />
                Analyze Brief
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History size={18} />
                Analysis History
              </TabsTrigger>
            </TabsList>

            <TabsContent value="analyze" className="space-y-6">
              {/* Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload size={24} />
                    Upload Project Brief
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {pdfWorkerStatus === 'error' && (
                    <Alert className="mb-4">
                      <AlertTriangle size={16} />
                      <AlertDescription>
                        PDF processing is currently unavailable. Please refresh the page and try again.
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  <div 
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      isDragOver 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border'
                    } ${pdfWorkerStatus === 'error' ? 'opacity-50 pointer-events-none' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                      className="hidden"
                      id="file-upload"
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <FileText size={48} className={`mx-auto mb-4 transition-colors ${
                        isDragOver ? 'text-primary' : 'text-muted-foreground'
                      }`} />
                      <p className="text-lg font-medium mb-2">
                        {isDragOver ? 'Drop your PDF here' : 'Drop your PDF here or click to browse'}
                      </p>
                      <p className="text-muted-foreground mb-2">Maximum file size: 10MB • Supports text-based PDFs</p>
                      
                      {pdfWorkerStatus === 'checking' && (
                        <p className="text-xs text-yellow-600">⏳ Initializing PDF processor...</p>
                      )}
                      {pdfWorkerStatus === 'ready' && (
                        <p className="text-xs text-green-600">✓ PDF processor ready</p>
                      )}
                      {pdfWorkerStatus === 'error' && (
                        <p className="text-xs text-red-600">✗ PDF processor unavailable</p>
                      )}
                    </label>
                    
                    {uploadedFile && (
                      <div className="mt-4 p-4 bg-secondary rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{uploadedFile.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {Math.round(uploadedFile.size / 1024)} KB
                            </p>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={resetAnalysis}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {extractedText && (
                    <div className="mt-6">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Extracted Text Preview:</h4>
                        <Badge variant="secondary" className="text-xs">
                          {extractedText.length.toLocaleString()} chars
                        </Badge>
                      </div>
                      <div className="bg-muted p-4 rounded-lg max-h-40 overflow-y-auto text-sm">
                        {extractedText.substring(0, 500)}
                        {extractedText.length > 500 && '...'}
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <p className="text-xs text-muted-foreground">
                          Preview shows first 500 characters
                        </p>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            navigator.clipboard.writeText(extractedText)
                            toast.success('Text copied to clipboard')
                          }}
                          className="text-xs"
                        >
                          Copy Full Text
                        </Button>
                      </div>
                      
                      <Button 
                        onClick={analyzeDocument}
                        disabled={isAnalyzing || pdfWorkerStatus !== 'ready'}
                        className="mt-4 w-full"
                        size="lg"
                      >
                        {isAnalyzing ? 'Analyzing...' : 'Analyze Brief'}
                      </Button>

                      {isAnalyzing && (
                        <div className="mt-4 space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Analysis Progress</span>
                            <span>{progress}%</span>
                          </div>
                          <Progress value={progress} className="w-full" />
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Results Section */}
              {currentAnalysis && (
                <div className="space-y-6">
                  {/* Overall Score */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Investability Score</span>
                        <div className="flex items-center gap-2">
                          <span className="text-3xl font-bold">{currentAnalysis.overallScore}</span>
                          <span className="text-lg text-muted-foreground">/10</span>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <Progress 
                          value={currentAnalysis.overallScore * 10} 
                          className="w-full h-2"
                        />
                        <p className="text-muted-foreground">{currentAnalysis.summary}</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Category Scores */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Category Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {Object.entries(currentAnalysis.scores).map(([category, score]) => (
                          <div key={category} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="font-medium capitalize">
                              {category.replace(/([A-Z])/g, ' $1').trim()}
                            </span>
                            <Badge variant={getScoreBadgeVariant(score)}>
                              {score}/10
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Detailed Analysis */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Detailed Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="single" collapsible className="w-full">
                        {Object.entries(currentAnalysis.insights).map(([category, insight]) => (
                          <AccordionItem key={category} value={category}>
                            <AccordionTrigger className="text-left">
                              <div className="flex items-center justify-between w-full mr-4">
                                <span className="capitalize">
                                  {category.replace(/([A-Z])/g, ' $1').trim()}
                                </span>
                                <Badge variant={getScoreBadgeVariant(currentAnalysis.scores[category as keyof typeof currentAnalysis.scores])}>
                                  {currentAnalysis.scores[category as keyof typeof currentAnalysis.scores]}/10
                                </Badge>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent>
                              <p className="text-muted-foreground">{insight}</p>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>

                  {/* Recommendations */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp size={24} />
                        Recommendations
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {currentAnalysis.recommendations.map((rec, index) => (
                          <Alert key={index}>
                            <CheckCircle size={16} />
                            <AlertDescription>{rec}</AlertDescription>
                          </Alert>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="history" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Analysis History</CardTitle>
                </CardHeader>
                <CardContent>
                  {analyses.length === 0 ? (
                    <div className="text-center py-8">
                      <FileText size={48} className="mx-auto mb-4 text-muted-foreground" />
                      <p className="text-muted-foreground">No analyses yet. Upload a brief to get started.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {analyses.map((analysis) => (
                        <div 
                          key={analysis.id}
                          className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-secondary/50"
                          onClick={() => setCurrentAnalysis(analysis)}
                        >
                          <div>
                            <h4 className="font-medium">{analysis.fileName}</h4>
                            <p className="text-sm text-muted-foreground">
                              {new Date(analysis.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={getScoreBadgeVariant(analysis.overallScore)}>
                              {analysis.overallScore}/10
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Toaster />
    </>
  )
}

export default App