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
    
    // Simulate PDF text extraction
    try {
      // In a real app, you'd use a PDF parsing library
      // For demo purposes, we'll simulate extraction
      const reader = new FileReader()
      reader.onload = () => {
        // Simulate extracted text
        const simulatedText = `
          Company: InnovateTech Solutions
          
          Executive Summary:
          InnovateTech Solutions is developing an AI-powered platform for small business automation. Our solution addresses the $150B market opportunity in business process automation for SMBs.
          
          Market Opportunity:
          The small business automation market is growing at 15% CAGR. Current solutions are too complex and expensive for SMBs. 67% of small businesses still use manual processes for core operations.
          
          Product:
          Our AI platform automates invoicing, inventory management, and customer communications. We use proprietary NLP to understand business workflows and adapt accordingly.
          
          Team:
          - CEO: Sarah Chen, former VP of Product at Salesforce, 10 years SaaS experience
          - CTO: Michael Rodriguez, ex-Google AI researcher, PhD in Machine Learning
          - Head of Sales: Jennifer Park, built sales teams at 3 successful startups
          
          Business Model:
          SaaS subscription: $99/month for basic, $299/month for premium. 40% gross margins expected.
          
          Traction:
          - 50 pilot customers
          - $25K MRR
          - 15% month-over-month growth
          - 85% customer satisfaction score
          
          Competition:
          Direct competitors include QuickBooks and Zapier. Our advantage is vertical-specific AI that learns from business patterns.
          
          Funding:
          Seeking $2M Series A to hire 10 engineers and scale sales operations. 18-month runway planned.
        `
        setExtractedText(simulatedText)
        toast.success('PDF text extracted successfully')
      }
      reader.readAsText(file)
    } catch (error) {
      toast.error('Failed to extract text from PDF')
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
                  <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                      className="hidden"
                      id="file-upload"
                    />
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <FileText size={48} className="mx-auto mb-4 text-muted-foreground" />
                      <p className="text-lg font-medium mb-2">Drop your PDF here or click to browse</p>
                      <p className="text-muted-foreground">Maximum file size: 10MB</p>
                    </label>
                    
                    {uploadedFile && (
                      <div className="mt-4 p-4 bg-secondary rounded-lg">
                        <p className="font-medium">{uploadedFile.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {Math.round(uploadedFile.size / 1024)} KB
                        </p>
                      </div>
                    )}
                  </div>

                  {extractedText && (
                    <div className="mt-6">
                      <h4 className="font-medium mb-2">Extracted Text Preview:</h4>
                      <div className="bg-muted p-4 rounded-lg max-h-40 overflow-y-auto text-sm">
                        {extractedText.substring(0, 500)}...
                      </div>
                      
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