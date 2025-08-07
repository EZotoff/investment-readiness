import { useState } from 'react'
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

// Set up PDF.js worker - try multiple fallback options
try {
  // Primary: Use CDN worker for better compatibility
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js'
} catch {
  // Fallback: Use local worker
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.js',
    import.meta.url
  ).toString()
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
      // Convert file to ArrayBuffer for PDF.js
      const arrayBuffer = await file.arrayBuffer()
      
      // Create loading task with better error handling
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        useSystemFonts: true,
        disableFontFace: false,
        isEvalSupported: false,
        disableAutoFetch: false,
        disableStream: false
      })
      
      // Load the PDF document
      const pdf = await loadingTask.promise
      
      let extractedText = ''
      let successfulPages = 0
      
      // Extract text from each page with individual error handling
      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        try {
          const page = await pdf.getPage(pageNum)
          const textContent = await page.getTextContent({
            includeMarkedContent: false,
            disableCombineTextItems: false
          })
          
          // Combine all text items from the page with better spacing
          const pageText = textContent.items
            .filter((item: any) => item.str && item.str.trim())
            .map((item: any) => item.str)
            .join(' ')
            .replace(/\s+/g, ' ') // Normalize whitespace
          
          if (pageText.trim()) {
            extractedText += pageText + '\n\n'
            successfulPages++
          }
          
          // Clean up page resources
          page.cleanup()
        } catch (pageError) {
          console.warn(`Failed to extract text from page ${pageNum}:`, pageError)
          // Continue with other pages
        }
      }
      
      // Clean up PDF resources
      pdf.destroy()
      
      if (extractedText.trim().length === 0) {
        toast.error('No readable text found in PDF. The file might be image-based, scanned, or protected.')
        setUploadedFile(null)
        return
      }
      
      if (successfulPages < pdf.numPages) {
        toast.warning(`Extracted text from ${successfulPages} of ${pdf.numPages} pages`)
      } else {
        toast.success(`Successfully extracted text from ${pdf.numPages} pages`)
      }
      
      setExtractedText(extractedText.trim())
      
    } catch (error) {
      console.error('PDF parsing error:', error)
      let errorMessage = 'Failed to extract text from PDF.'
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('Invalid PDF structure')) {
          errorMessage = 'Invalid PDF file format. Please ensure the file is not corrupted.'
        } else if (error.message.includes('Password')) {
          errorMessage = 'PDF is password protected. Please provide an unprotected file.'
        } else if (error.message.includes('network')) {
          errorMessage = 'Network error loading PDF worker. Please try again.'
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
                  <div 
                    className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      isDragOver 
                        ? 'border-primary bg-primary/5' 
                        : 'border-border'
                    }`}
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
                      <p className="text-muted-foreground">Maximum file size: 10MB • Supports text-based PDFs</p>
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
                      <h4 className="font-medium mb-2">Extracted Text Preview:</h4>
                      <div className="bg-muted p-4 rounded-lg max-h-40 overflow-y-auto text-sm">
                        {extractedText.substring(0, 500)}
                        {extractedText.length > 500 && '...'}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Total characters extracted: {extractedText.length.toLocaleString()}
                      </p>
                      
                      <Button 
                        onClick={analyzeDocument}
                        disabled={isAnalyzing}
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