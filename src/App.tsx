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

// Enhanced PDF.js worker setup with comprehensive fallbacks
const initializePdfJs = () => {
  const fallbackWorkers = [
    // Try bundled worker first
    () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.js',
        import.meta.url
      ).toString()
    },
    // Try direct path
    () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.min.js'
    },
    // Try CDN with current version
    () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.54/build/pdf.worker.min.js'
    },
    // Try CDN backup
    () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/5.4.54/pdf.worker.min.js'
    },
    // Last resort: generic worker
    () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'
    }
  ]

  for (const setupWorker of fallbackWorkers) {
    try {
      setupWorker()
      console.log('PDF.js worker set to:', pdfjsLib.GlobalWorkerOptions.workerSrc)
      break
    } catch (error) {
      console.warn('Failed worker setup, trying next option:', error)
    }
  }
}

initializePdfJs()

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

  // Alternative PDF extraction using File API and binary parsing
  const attemptBinaryExtraction = async (file: File): Promise<string> => {
    console.log('Attempting binary PDF extraction...')
    
    try {
      const arrayBuffer = await file.arrayBuffer()
      const uint8Array = new Uint8Array(arrayBuffer)
      
      // Convert to text string for basic text search
      let text = ''
      for (let i = 0; i < uint8Array.length; i++) {
        text += String.fromCharCode(uint8Array[i])
      }
      
      // Look for text streams in PDF
      const textRegex = /BT\s*(.*?)\s*ET/g
      const streamRegex = /stream\s*(.*?)\s*endstream/g
      const textMatches = []
      
      let match
      while ((match = textRegex.exec(text)) !== null) {
        textMatches.push(match[1])
      }
      
      while ((match = streamRegex.exec(text)) !== null) {
        const streamContent = match[1]
        // Look for readable text in streams
        const readableText = streamContent.replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim()
        if (readableText.length > 10) {
          textMatches.push(readableText)
        }
      }
      
      const extractedText = textMatches.join(' ').replace(/\s+/g, ' ').trim()
      
      if (extractedText.length > 50) {
        return extractedText
      }
      
      throw new Error('No text found in binary extraction')
    } catch (error) {
      console.error('Binary extraction failed:', error)
      throw error
    }
  }

  // Simplified PDF.js extraction without worker dependency
  const attemptSimplePdfExtraction = async (file: File): Promise<string> => {
    console.log('Attempting simple PDF extraction...')
    
    try {
      const arrayBuffer = await file.arrayBuffer()
      
      // Create a loading task with minimal configuration
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        useSystemFonts: false,
        disableFontFace: true,
        isEvalSupported: false,
        disableAutoFetch: true,
        disableStream: true,
        disableWebGL: true,
        verbosity: 0,
        // Force fallback mode
        useWorkerFetch: false,
        isOffscreenCanvasSupported: false
      })
      
      const pdf = await loadingTask.promise
      let text = ''
      
      // Only try first 3 pages to avoid timeouts
      const maxPages = Math.min(pdf.numPages, 3)
      
      for (let i = 1; i <= maxPages; i++) {
        try {
          const page = await pdf.getPage(i)
          const textContent = await page.getTextContent({
            includeMarkedContent: false,
            disableCombineTextItems: true
          })
          
          const pageText = textContent.items
            .map((item: any) => item.str || '')
            .filter(str => str.trim())
            .join(' ')
          
          if (pageText.trim()) {
            text += pageText + ' '
          }
          
          page.cleanup()
        } catch (pageError) {
          console.warn(`Simple extraction failed on page ${i}:`, pageError)
        }
      }
      
      pdf.destroy()
      return text.trim()
    } catch (error) {
      console.error('Simple PDF extraction failed:', error)
      throw error
    }
  }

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
    
    // Array of extraction methods to try in order
    const extractionMethods = [
      {
        name: 'Standard PDF.js',
        method: async () => {
          console.log('Trying standard PDF.js extraction...')
          const arrayBuffer = await file.arrayBuffer()
          
          const loadingTask = pdfjsLib.getDocument({
            data: arrayBuffer,
            useSystemFonts: true,
            disableFontFace: false,
            isEvalSupported: false,
            disableAutoFetch: false,
            disableStream: false,
            cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.54/cmaps/',
            cMapPacked: true,
            standardFontDataUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.54/standard_fonts/',
            verbosity: 0
          })
          
          const pdf = await Promise.race([
            loadingTask.promise,
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('PDF loading timeout')), 15000)
            )
          ]) as any
          
          let text = ''
          const maxPages = Math.min(pdf.numPages, 10) // Limit pages for performance
          
          for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
            const page = await pdf.getPage(pageNum)
            const textContent = await page.getTextContent({
              includeMarkedContent: false,
              disableCombineTextItems: false,
              normalizeWhitespace: true
            })
            
            const pageText = textContent.items
              .filter((item: any) => item.str && item.str.trim())
              .map((item: any) => item.str.trim())
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim()
            
            if (pageText) {
              text += pageText + '\n\n'
            }
            
            page.cleanup()
          }
          
          pdf.destroy()
          return text.trim()
        }
      },
      {
        name: 'Simple PDF.js',
        method: () => attemptSimplePdfExtraction(file)
      },
      {
        name: 'Fallback PDF.js',
        method: () => attemptFallbackExtraction(file)
      },
      {
        name: 'Binary extraction',
        method: () => attemptBinaryExtraction(file)
      }
    ]

    let extractedText = ''
    let successfulMethod = ''

    // Try each extraction method until one succeeds
    for (const { name, method } of extractionMethods) {
      try {
        console.log(`Attempting ${name}...`)
        const result = await method()
        
        if (result && result.trim().length > 100) { // Require minimum content
          extractedText = result.trim()
          successfulMethod = name
          console.log(`${name} succeeded with ${extractedText.length} characters`)
          break
        } else if (result && result.trim().length > 20) {
          // Accept shorter content as last resort
          extractedText = result.trim()
          successfulMethod = name + ' (limited content)'
          console.log(`${name} succeeded with limited content: ${extractedText.length} characters`)
          break
        } else {
          console.log(`${name} returned insufficient content`)
        }
      } catch (error) {
        console.warn(`${name} failed:`, error)
        // Continue to next method
      }
    }

    if (extractedText.length === 0) {
      let errorMessage = 'Failed to extract text from PDF using all available methods.'
      
      if (pdfWorkerStatus === 'error') {
        errorMessage += ' PDF processing system is not available. Please try:'
        errorMessage += '\n• Refresh the page and try again'
        errorMessage += '\n• Check your internet connection'
        errorMessage += '\n• Try a different PDF file'
      } else {
        errorMessage += ' The file might be:'
        errorMessage += '\n• Image-based (scanned) without OCR text'
        errorMessage += '\n• Password protected or encrypted'
        errorMessage += '\n• Corrupted or invalid format'
      }
      
      toast.error(errorMessage)
      setUploadedFile(null)
      setExtractedText('')
      return
    }

    // Success - show results
    if (successfulMethod.includes('Binary') || successfulMethod.includes('limited')) {
      toast.warning(`Text extracted using ${successfulMethod}. Quality may be reduced.`)
    } else {
      toast.success(`Successfully extracted text using ${successfulMethod}`)
    }
    
    setExtractedText(extractedText)
  }

  const analyzeDocument = async () => {
    if (!extractedText || extractedText.trim().length < 50) {
      toast.error('Please provide sufficient text content (at least 50 characters)')
      return
    }

    setIsAnalyzing(true)
    setProgress(0)

    try {
      // Simulate analysis progress
      const progressSteps = [10, 25, 40, 60, 80]
      for (const step of progressSteps) {
        setProgress(step)
        await new Promise(resolve => setTimeout(resolve, 200))
      }

      // Truncate text if too long (keep first 8000 chars to avoid token limits)
      const textToAnalyze = extractedText.length > 8000 
        ? extractedText.substring(0, 8000) + "\n\n[Document truncated for analysis...]"
        : extractedText

      toast.info('Sending to AI analyst...')
      setProgress(85)

      // Create analysis prompt with proper structure
      const prompt = spark.llmPrompt`You are an expert VC analyst. Analyze this startup project brief and provide detailed scores and insights based on typical VC evaluation criteria.

Document text:
${textToAnalyze}

Rate each category from 1-10 based on the document content. Be thorough and specific in your analysis:

1. Market: Market size, growth potential, customer pain validation, TAM/SAM analysis
2. Product: Solution clarity, technical feasibility, differentiation, IP/defensibility  
3. Team: Founder experience, team composition, domain expertise, track record
4. Business: Revenue model, unit economics, early traction, monetization strategy
5. GTM: Go-to-market strategy, customer acquisition plan, sales channels
6. Competition: Competitive landscape analysis, positioning, competitive advantages
7. Vision: Long-term vision, strategic roadmap clarity, scalability potential
8. Funding: Funding ask reasonableness, use of funds plan, runway planning
9. RedFlags: Risk assessment, potential obstacles, warning signs (higher score = fewer red flags)

You must respond with ONLY valid JSON in this exact format:
{
  "scores": {
    "market": 7,
    "product": 8,
    "team": 6,
    "business": 7,
    "gtm": 5,
    "competition": 6,
    "vision": 8,
    "funding": 7,
    "redFlags": 6
  },
  "insights": {
    "market": "Detailed analysis of market opportunity and size...",
    "product": "Assessment of product viability and differentiation...",
    "team": "Evaluation of team capabilities and experience...",
    "business": "Analysis of business model and traction...",
    "gtm": "Assessment of go-to-market strategy...",
    "competition": "Competitive landscape analysis...",
    "vision": "Evaluation of long-term vision and roadmap...",
    "funding": "Assessment of funding requirements and use...",
    "redFlags": "Risk analysis and potential concerns..."
  },
  "summary": "Overall assessment summary highlighting key strengths and weaknesses",
  "recommendations": [
    "Specific actionable recommendation 1",
    "Specific actionable recommendation 2",
    "Specific actionable recommendation 3"
  ]
}`

      console.log('Sending analysis request...')
      const analysisResult = await spark.llm(prompt, 'gpt-4o', true)
      console.log('Raw LLM response:', analysisResult)
      
      setProgress(95)
      toast.info('Processing analysis results...')

      let parsedResult
      try {
        parsedResult = JSON.parse(analysisResult)
      } catch (parseError) {
        console.error('JSON parse error:', parseError)
        console.log('Attempting to extract JSON from response...')
        
        // Try to extract JSON from response if it's wrapped in other text
        const jsonMatch = analysisResult.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          parsedResult = JSON.parse(jsonMatch[0])
        } else {
          throw new Error('Invalid JSON response from analysis')
        }
      }

      // Validate the response structure
      if (!parsedResult.scores || !parsedResult.insights) {
        throw new Error('Invalid response structure - missing required fields')
      }

      // Ensure all required scores are present
      const requiredCategories = ['market', 'product', 'team', 'business', 'gtm', 'competition', 'vision', 'funding', 'redFlags']
      const missingScores = requiredCategories.filter(cat => 
        typeof parsedResult.scores[cat] !== 'number' || 
        parsedResult.scores[cat] < 1 || 
        parsedResult.scores[cat] > 10
      )

      if (missingScores.length > 0) {
        console.warn('Missing or invalid scores for:', missingScores)
        // Fill in missing scores with default value of 5
        missingScores.forEach(cat => {
          parsedResult.scores[cat] = 5
          if (!parsedResult.insights[cat]) {
            parsedResult.insights[cat] = 'Insufficient information provided in the document to evaluate this category.'
          }
        })
      }

      // Calculate overall score
      const scoreValues = Object.values(parsedResult.scores) as number[]
      const overallScore = Math.round(scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length * 10) / 10

      const analysis: AnalysisResult = {
        id: Date.now().toString(),
        fileName: uploadedFile?.name || 'Manual Text Input',
        timestamp: Date.now(),
        overallScore,
        scores: {
          market: parsedResult.scores.market || 5,
          product: parsedResult.scores.product || 5,
          team: parsedResult.scores.team || 5,
          business: parsedResult.scores.business || 5,
          gtm: parsedResult.scores.gtm || 5,
          competition: parsedResult.scores.competition || 5,
          vision: parsedResult.scores.vision || 5,
          funding: parsedResult.scores.funding || 5,
          redFlags: parsedResult.scores.redFlags || 5
        },
        insights: {
          market: parsedResult.insights.market || 'No market analysis provided.',
          product: parsedResult.insights.product || 'No product analysis provided.',
          team: parsedResult.insights.team || 'No team analysis provided.',
          business: parsedResult.insights.business || 'No business model analysis provided.',
          gtm: parsedResult.insights.gtm || 'No go-to-market analysis provided.',
          competition: parsedResult.insights.competition || 'No competitive analysis provided.',
          vision: parsedResult.insights.vision || 'No vision analysis provided.',
          funding: parsedResult.insights.funding || 'No funding analysis provided.',
          redFlags: parsedResult.insights.redFlags || 'No risk assessment provided.'
        },
        summary: parsedResult.summary || 'Analysis completed based on available document content.',
        recommendations: Array.isArray(parsedResult.recommendations) ? 
          parsedResult.recommendations : 
          ['Consider providing more detailed information in key areas for a more comprehensive analysis.']
      }

      setCurrentAnalysis(analysis)
      setAnalyses(prev => [analysis, ...prev])
      setProgress(100)
      toast.success('Analysis completed successfully')

    } catch (error) {
      console.error('Analysis error details:', error)
      
      let errorMessage = 'Analysis failed. Please try again.'
      
      if (error instanceof Error) {
        if (error.message.includes('JSON')) {
          errorMessage = 'Failed to parse analysis results. The AI response was malformed.'
        } else if (error.message.includes('Invalid response structure')) {
          errorMessage = 'Analysis completed but response format was invalid.'
        } else if (error.message.includes('network') || error.message.includes('fetch')) {
          errorMessage = 'Network error. Please check your connection and try again.'
        } else {
          errorMessage = `Analysis failed: ${error.message}`
        }
      }
      
      toast.error(errorMessage)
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
                  {pdfWorkerStatus === 'checking' && (
                    <Alert className="mb-4">
                      <AlertTriangle size={16} />
                      <AlertDescription>
                        PDF processing is initializing. Please wait a moment before uploading.
                      </AlertDescription>
                    </Alert>
                  )}
                  
                  <div 
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      isDragOver 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border'
                    } ${pdfWorkerStatus === 'checking' ? 'opacity-50 pointer-events-none' : ''}`}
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
                        <p className="text-xs text-green-600">✓ PDF processor ready (4 extraction methods available)</p>
                      )}
                      {pdfWorkerStatus === 'error' && (
                        <p className="text-xs text-orange-600">⚠ Standard processor unavailable, using fallback methods</p>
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
                        disabled={isAnalyzing || pdfWorkerStatus === 'checking'}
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

              {/* Text Input Fallback */}
              {!extractedText && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText size={24} />
                      Alternative: Paste Text Manually
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      If PDF extraction fails, you can copy and paste the text content of your project brief here:
                    </p>
                    <textarea
                      className="w-full h-40 p-4 border rounded-lg resize-none"
                      placeholder="Paste your project brief text here..."
                      value={extractedText}
                      onChange={(e) => {
                        setExtractedText(e.target.value)
                        // Don't show success toast on every keystroke, only when substantial content is added
                        if (e.target.value.trim().length > 100 && extractedText.trim().length <= 100) {
                          toast.success('Text input received - ready for analysis')
                        }
                      }}
                    />
                    
                    {/* Character count */}
                    <div className="mt-2 flex justify-between items-center text-xs text-muted-foreground">
                      <span>
                        {extractedText.length > 0 ? `${extractedText.length} characters` : 'No text entered'}
                      </span>
                      <span>
                        {extractedText.trim().length >= 50 ? 
                          '✓ Ready for analysis' : 
                          `Need ${50 - extractedText.trim().length} more characters`
                        }
                      </span>
                    </div>
                    {extractedText.trim() && (
                      <div className="mt-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Text Ready</span>
                          <Badge variant="secondary" className="text-xs">
                            {extractedText.length.toLocaleString()} chars
                          </Badge>
                        </div>
                        <Button 
                          onClick={analyzeDocument}
                          disabled={isAnalyzing || extractedText.trim().length < 50}
                          className="w-full"
                          size="lg"
                        >
                          {isAnalyzing ? 'Analyzing...' : 
                           extractedText.trim().length < 50 ? 
                           `Need ${50 - extractedText.trim().length} more characters` : 
                           'Analyze Text'}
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
              )}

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