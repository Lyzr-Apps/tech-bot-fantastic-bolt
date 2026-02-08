'use client'

import React, { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, Search, FileText, Video, ChevronDown, ChevronUp, Copy, Download, Clock, ExternalLink, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react'

// TypeScript interfaces from test responses
interface ResearchFindings {
  topic: string
  key_insights: string[]
  resources: string[]
}

interface TestDocumentation {
  test_subject: string
  key_findings: string[]
  recommendations: string[]
}

interface YoutubeDescription {
  title: string
  full_description: string
}

interface TechContentManagerResult {
  project_title: string
  research_findings: ResearchFindings
  test_documentation: TestDocumentation
  youtube_description: YoutubeDescription
  content_package_summary: string
  next_steps: string[]
}

interface ResearchSession {
  id: string
  topic: string
  testingNotes: string
  timestamp: string
  result: TechContentManagerResult | null
  error?: string
}

const MANAGER_AGENT_ID = '6987f75df8f483cee28b9a5d'

export default function Home() {
  // State Management
  const [topic, setTopic] = useState('')
  const [testingNotes, setTestingNotes] = useState('')
  const [currentSession, setCurrentSession] = useState<ResearchSession | null>(null)
  const [history, setHistory] = useState<ResearchSession[]>([])
  const [isResearching, setIsResearching] = useState(false)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'results' | 'history'>('dashboard')

  // Expandable sections
  const [expandedSections, setExpandedSections] = useState({
    research: true,
    testing: true,
    description: true
  })

  // Copy feedback
  const [copyFeedback, setCopyFeedback] = useState<{ [key: string]: boolean }>({})

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('tech-explorer-history')
    if (saved) {
      try {
        setHistory(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to load history:', e)
      }
    }
  }, [])

  // Save history to localStorage
  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem('tech-explorer-history', JSON.stringify(history))
    }
  }, [history])

  const handleResearch = async () => {
    if (!topic.trim()) return

    setIsResearching(true)
    setActiveTab('results')

    const sessionId = `session-${Date.now()}`
    const newSession: ResearchSession = {
      id: sessionId,
      topic: topic.trim(),
      testingNotes: testingNotes.trim(),
      timestamp: new Date().toISOString(),
      result: null
    }

    setCurrentSession(newSession)

    // Construct message
    const message = testingNotes.trim()
      ? `Research and document: ${topic}. Testing Notes: ${testingNotes}`
      : `Research and document: ${topic}`

    try {
      const response = await callAIAgent(message, MANAGER_AGENT_ID)

      if (response.success && response.response.status === 'success') {
        const result = response.response.result as TechContentManagerResult
        const completedSession = { ...newSession, result }
        setCurrentSession(completedSession)
        setHistory(prev => [completedSession, ...prev].slice(0, 50)) // Keep last 50
      } else {
        const errorSession = {
          ...newSession,
          error: response.error || 'Failed to generate content'
        }
        setCurrentSession(errorSession)
        setHistory(prev => [errorSession, ...prev].slice(0, 50))
      }
    } catch (error) {
      const errorSession = {
        ...newSession,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }
      setCurrentSession(errorSession)
      setHistory(prev => [errorSession, ...prev].slice(0, 50))
    } finally {
      setIsResearching(false)
    }
  }

  const handleCopy = async (text: string, key: string) => {
    const success = await copyToClipboard(text)
    if (success) {
      setCopyFeedback(prev => ({ ...prev, [key]: true }))
      setTimeout(() => {
        setCopyFeedback(prev => ({ ...prev, [key]: false }))
      }, 2000)
    }
  }

  const handleDownload = () => {
    if (!currentSession?.result) return

    const { result } = currentSession
    let content = `# ${result.project_title}\n\n`
    content += `Generated: ${new Date(currentSession.timestamp).toLocaleString()}\n\n`
    content += `## Topic\n${currentSession.topic}\n\n`

    if (currentSession.testingNotes) {
      content += `## Testing Notes\n${currentSession.testingNotes}\n\n`
    }

    content += `## Research Findings\n\n`
    content += `**Key Insights:**\n${result.research_findings.key_insights.map(i => `- ${i}`).join('\n')}\n\n`
    content += `**Resources:**\n${result.research_findings.resources.map(r => `- ${r}`).join('\n')}\n\n`

    content += `## Test Documentation\n\n`
    content += `**Subject:** ${result.test_documentation.test_subject}\n\n`
    content += `**Key Findings:**\n${result.test_documentation.key_findings.map(f => `- ${f}`).join('\n')}\n\n`
    content += `**Recommendations:**\n${result.test_documentation.recommendations.map(r => `- ${r}`).join('\n')}\n\n`

    content += `## YouTube Description\n\n`
    content += `**Title:** ${result.youtube_description.title}\n\n`
    content += result.youtube_description.full_description

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${result.project_title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const loadSession = (session: ResearchSession) => {
    setCurrentSession(session)
    setActiveTab('results')
  }

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary">Tech Explorer Studio</h1>
              <p className="text-sm text-muted-foreground">Research, Document & Create Content</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={activeTab === 'dashboard' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('dashboard')}
                className="gap-2"
              >
                <Search className="w-4 h-4" />
                Dashboard
              </Button>
              <Button
                variant={activeTab === 'results' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('results')}
                className="gap-2"
                disabled={!currentSession}
              >
                <FileText className="w-4 h-4" />
                Results
              </Button>
              <Button
                variant={activeTab === 'history' ? 'default' : 'ghost'}
                onClick={() => setActiveTab('history')}
                className="gap-2"
              >
                <Clock className="w-4 h-4" />
                History
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Research Dashboard */}
        {activeTab === 'dashboard' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <Card className="shadow-2xl border-2">
              <CardHeader>
                <CardTitle className="text-xl">Research Topic</CardTitle>
                <CardDescription>Enter the bot, tool, or technology you want to research and document</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input
                  placeholder="Enter bot/tech name to research... (e.g., Claude MCP servers, Notion API, GitHub Copilot)"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="text-lg h-12"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && topic.trim()) {
                      handleResearch()
                    }
                  }}
                />
              </CardContent>
            </Card>

            <Card className="shadow-2xl border-2">
              <CardHeader className="cursor-pointer" onClick={() => toggleSection('testing')}>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">Testing Notes (Optional)</CardTitle>
                    <CardDescription>Add your testing observations, performance notes, or setup details</CardDescription>
                  </div>
                  {expandedSections.testing ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </CardHeader>
              {expandedSections.testing && (
                <CardContent>
                  <Textarea
                    placeholder="Example: Tested with VS Code extension, found it connects well with SQLite databases. Performance was excellent. Had some initial setup issues but resolved by following docs."
                    value={testingNotes}
                    onChange={(e) => setTestingNotes(e.target.value)}
                    className="min-h-[150px] scrollbar-dracula"
                    maxLength={5000}
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    {testingNotes.length}/5000 characters
                  </p>
                </CardContent>
              )}
            </Card>

            <Button
              onClick={handleResearch}
              disabled={!topic.trim() || isResearching}
              className="w-full h-14 text-lg font-semibold shadow-lg hover:shadow-xl transition-all"
              size="lg"
            >
              {isResearching ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Researching & Documenting...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5 mr-2" />
                  Research & Document
                </>
              )}
            </Button>

            {/* Recent Topics */}
            {history.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Topics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {history.slice(0, 8).map((session) => (
                      <Button
                        key={session.id}
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setTopic(session.topic)
                          setTestingNotes(session.testingNotes)
                        }}
                        className="text-xs"
                      >
                        {session.topic}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Results View */}
        {activeTab === 'results' && (
          <div className="max-w-5xl mx-auto space-y-6">
            {isResearching && (
              <Card className="border-primary/50 shadow-lg">
                <CardContent className="py-8 text-center">
                  <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-primary" />
                  <h3 className="text-lg font-semibold mb-2">Processing Your Request</h3>
                  <p className="text-muted-foreground">
                    Researching latest information, analyzing testing notes, and generating content...
                  </p>
                </CardContent>
              </Card>
            )}

            {currentSession?.error && (
              <Card className="border-destructive shadow-lg">
                <CardContent className="py-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-destructive mb-1">Error</h3>
                      <p className="text-sm text-muted-foreground">{currentSession.error}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                          setTopic(currentSession.topic)
                          setTestingNotes(currentSession.testingNotes)
                          setActiveTab('dashboard')
                        }}
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Try Again
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {currentSession?.result && !isResearching && (
              <>
                {/* Action Bar */}
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-2xl font-bold">{currentSession.result.project_title}</h2>
                    <p className="text-sm text-muted-foreground">
                      Generated on {new Date(currentSession.timestamp).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => handleCopy(
                        currentSession.result!.youtube_description.full_description,
                        'all'
                      )}
                    >
                      {copyFeedback['all'] ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copy All
                        </>
                      )}
                    </Button>
                    <Button onClick={handleDownload}>
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </div>

                {/* Research Findings Card */}
                <Card className="shadow-xl border-2">
                  <CardHeader
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => toggleSection('research')}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Search className="w-5 h-5 text-primary" />
                        <div>
                          <CardTitle>Research Findings</CardTitle>
                          <CardDescription>{currentSession.result.research_findings.topic}</CardDescription>
                        </div>
                      </div>
                      {expandedSections.research ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </CardHeader>
                  {expandedSections.research && (
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-semibold mb-2 text-accent">Key Insights</h4>
                        <ul className="space-y-2">
                          {currentSession.result.research_findings.key_insights.map((insight, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-primary mt-1">•</span>
                              <span className="text-sm">{insight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2 text-accent">Resources & Links</h4>
                        <ul className="space-y-2">
                          {currentSession.result.research_findings.resources.map((resource, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <ExternalLink className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                              <span className="text-sm break-all">{resource}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* Test Documentation Card */}
                <Card className="shadow-xl border-2">
                  <CardHeader
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => toggleSection('testing')}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-accent" />
                        <div>
                          <CardTitle>Test Documentation</CardTitle>
                          <CardDescription>{currentSession.result.test_documentation.test_subject}</CardDescription>
                        </div>
                      </div>
                      {expandedSections.testing ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </CardHeader>
                  {expandedSections.testing && (
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-semibold mb-2 text-accent">Key Findings</h4>
                        <ul className="space-y-2">
                          {currentSession.result.test_documentation.key_findings.map((finding, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                              <span className="text-sm">{finding}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-2 text-accent">Recommendations</h4>
                        <ul className="space-y-2">
                          {currentSession.result.test_documentation.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-primary mt-1">→</span>
                              <span className="text-sm">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* YouTube Description Card */}
                <Card className="shadow-xl border-2 border-primary/30">
                  <CardHeader
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => toggleSection('description')}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Video className="w-5 h-5 text-primary" />
                        <div>
                          <CardTitle>YouTube Description</CardTitle>
                          <CardDescription>{currentSession.result.youtube_description.title}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCopy(
                              currentSession.result!.youtube_description.full_description,
                              'description'
                            )
                          }}
                        >
                          {copyFeedback['description'] ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 mr-2" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4 mr-2" />
                              Copy
                            </>
                          )}
                        </Button>
                        {expandedSections.description ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>
                  </CardHeader>
                  {expandedSections.description && (
                    <CardContent>
                      <div className="bg-secondary rounded-lg p-4">
                        <pre className="whitespace-pre-wrap text-sm font-mono scrollbar-dracula overflow-x-auto">
                          {currentSession.result.youtube_description.full_description}
                        </pre>
                      </div>
                    </CardContent>
                  )}
                </Card>

                {/* Content Summary */}
                <Card className="shadow-lg">
                  <CardHeader>
                    <CardTitle className="text-lg">Content Package Summary</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      {currentSession.result.content_package_summary}
                    </p>
                    <div>
                      <h4 className="font-semibold mb-2">Next Steps</h4>
                      <ol className="space-y-2">
                        {currentSession.result.next_steps.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-primary font-semibold">{idx + 1}.</span>
                            <span className="text-sm">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

            {!currentSession && !isResearching && (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No Results Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Start a new research session from the Dashboard
                  </p>
                  <Button onClick={() => setActiveTab('dashboard')}>
                    Go to Dashboard
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* History */}
        {activeTab === 'history' && (
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-2xl font-bold">Research History</h2>
                <p className="text-sm text-muted-foreground">
                  {history.length} session{history.length !== 1 ? 's' : ''} saved
                </p>
              </div>
              {history.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    if (confirm('Clear all history? This cannot be undone.')) {
                      setHistory([])
                      localStorage.removeItem('tech-explorer-history')
                    }
                  }}
                >
                  Clear History
                </Button>
              )}
            </div>

            {history.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No History Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Your research sessions will appear here
                  </p>
                  <Button onClick={() => setActiveTab('dashboard')}>
                    Start Researching
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {history.map((session) => (
                  <Card
                    key={session.id}
                    className="cursor-pointer hover:border-primary/50 transition-all shadow-lg hover:shadow-xl"
                    onClick={() => loadSession(session)}
                  >
                    <CardContent className="py-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            {session.result ? (
                              <CheckCircle2 className="w-5 h-5 text-accent flex-shrink-0" />
                            ) : (
                              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                            )}
                            <h3 className="font-semibold text-lg">{session.topic}</h3>
                          </div>
                          {session.result && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                              {session.result.project_title}
                            </p>
                          )}
                          {session.error && (
                            <p className="text-sm text-destructive mb-2">
                              Error: {session.error}
                            </p>
                          )}
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(session.timestamp).toLocaleString()}
                            </span>
                            {session.testingNotes && (
                              <span className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                Has testing notes
                              </span>
                            )}
                          </div>
                        </div>
                        <Button variant="ghost" size="sm">
                          View
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-12 py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Tech Explorer Studio - Powered by AI Research Agents</p>
        </div>
      </footer>
    </div>
  )
}
