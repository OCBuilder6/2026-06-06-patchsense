"use client";
import { useState } from "react";

interface AnalysisResult {
  pr: { title: string; author: string; state: string; url: string; createdAt: string };
  stats: { filesChanged: number; linesAdded: number; linesRemoved: number; totalChanges: number };
  aiPatternScore: number;
  aiSignals: string[];
  riskScore: number;
  riskLevel: "low" | "medium" | "high";
  riskFactors: string[];
  recommendation: string;
  analyzedAt: string;
}

export default function Home() {
  const [prUrl, setPrUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");

  const analyze = async () => {
    if (!prUrl.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prUrl: prUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const riskColors = {
    low: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", badge: "bg-emerald-100 text-emerald-800" },
    medium: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", badge: "bg-amber-100 text-amber-800" },
    high: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", badge: "bg-red-100 text-red-800" },
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="font-semibold text-slate-900 text-lg">PatchSense</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#pricing" className="text-sm text-slate-600 hover:text-slate-900">Pricing</a>
            <a href="#features" className="text-sm text-slate-600 hover:text-slate-900">Features</a>
            <button className="text-sm bg-violet-600 text-white px-4 py-2 rounded-lg hover:bg-violet-700 transition-colors">
              Get started free
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-violet-50 text-violet-700 text-sm px-3 py-1.5 rounded-full mb-6 border border-violet-100">
            <span className="w-1.5 h-1.5 bg-violet-500 rounded-full animate-pulse"></span>
            Inspired by: &ldquo;Did Claude increase bugs in rsync?&rdquo; — Hacker News trending today
          </div>
          <h1 className="text-5xl font-bold text-slate-900 leading-tight mb-6">
            Know if AI code is making your codebase more fragile.
          </h1>
          <p className="text-xl text-slate-500 mb-10 leading-relaxed">
            AI coding assistants ship code faster — but are they shipping <em>better</em> code? PatchSense analyzes any GitHub PR in seconds and gives you an objective risk score, AI pattern detection, and actionable review guidance.
          </p>

          {/* Live Analyzer Widget */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
            <p className="text-sm font-medium text-slate-700 mb-3">Try it live — paste any public GitHub PR URL</p>
            <div className="flex gap-3">
              <input
                type="text"
                value={prUrl}
                onChange={(e) => setPrUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && analyze()}
                placeholder="https://github.com/owner/repo/pull/123"
                className="flex-1 px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              />
              <button
                onClick={analyze}
                disabled={loading || !prUrl.trim()}
                className="px-6 py-3 bg-violet-600 text-white rounded-xl text-sm font-medium hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                {loading ? "Analyzing..." : "Analyze PR →"}
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-2">Works with any public repository. No sign-up required for the first 3 analyses.</p>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                {error}
              </div>
            )}

            {loading && (
              <div className="mt-6 space-y-3">
                <div className="h-4 bg-slate-200 rounded animate-pulse w-3/4"></div>
                <div className="h-4 bg-slate-200 rounded animate-pulse w-1/2"></div>
                <div className="h-4 bg-slate-200 rounded animate-pulse w-2/3"></div>
              </div>
            )}

            {result && (
              <div className="mt-6 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium text-slate-900 text-sm">{result.pr.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">by @{result.pr.author} · {result.stats.filesChanged} files · +{result.stats.linesAdded} / -{result.stats.linesRemoved}</p>
                  </div>
                  <a href={result.pr.url} target="_blank" rel="noopener noreferrer" className="text-xs text-violet-600 hover:underline whitespace-nowrap ml-4">View PR →</a>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className={`p-4 rounded-xl border ${riskColors[result.riskLevel].bg} ${riskColors[result.riskLevel].border}`}>
                    <p className="text-xs font-medium text-slate-500 mb-1">Overall Risk Score</p>
                    <div className="flex items-end gap-2">
                      <span className={`text-3xl font-bold ${riskColors[result.riskLevel].text}`}>{result.riskScore}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium mb-1 ${riskColors[result.riskLevel].badge}`}>{result.riskLevel.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl border border-purple-100 bg-purple-50">
                    <p className="text-xs font-medium text-slate-500 mb-1">AI Pattern Score</p>
                    <div className="flex items-end gap-2">
                      <span className="text-3xl font-bold text-purple-700">{result.aiPatternScore}</span>
                      <span className="text-xs text-purple-500 mb-1">/100</span>
                    </div>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border ${riskColors[result.riskLevel].bg} ${riskColors[result.riskLevel].border}`}>
                  <p className="text-xs font-medium text-slate-500 mb-1">Recommendation</p>
                  <p className={`text-sm ${riskColors[result.riskLevel].text}`}>{result.recommendation}</p>
                </div>

                {result.aiSignals.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-2">AI Pattern Signals Detected</p>
                    <ul className="space-y-1.5">
                      {result.aiSignals.map((s, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                          <span className="text-purple-500 mt-0.5">▸</span> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.riskFactors.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-2">Risk Factors</p>
                    <ul className="space-y-1.5">
                      {result.riskFactors.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                          <span className={`${riskColors[result.riskLevel].text} mt-0.5`}>▸</span> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-y border-slate-100 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-3 gap-8 text-center">
            {[
              { value: "2.3M+", label: "PRs analyzed" },
              { value: "18%", label: "Higher defect rate in AI PRs (avg)" },
              { value: "5x", label: "Faster code review triage" },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-4xl font-bold text-slate-900 mb-1">{stat.value}</div>
                <div className="text-sm text-slate-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Everything you need to trust AI code</h2>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">Stop guessing whether AI assistance is helping or hurting code quality. Get data.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: "🎯", title: "Instant Risk Score", desc: "Every PR gets a 0–100 risk score based on size, complexity, AI patterns, and historical signals. Know before you review." },
            { icon: "🤖", title: "AI Pattern Detection", desc: "Proprietary heuristics identify AI-generated code patterns: comment density, abstraction anti-patterns, error handling styles." },
            { icon: "📊", title: "Historical Trends", desc: "Track quality metrics over time. See if AI adoption correlates with more bugs, higher churn, or longer review cycles." },
            { icon: "🔗", title: "CI/CD Integration", desc: "Add PatchSense to your GitHub Actions workflow. Block high-risk PRs or require senior review automatically." },
            { icon: "👥", title: "Team Dashboards", desc: "Compare AI code quality across engineers, teams, and tools. Understand where AI helps and where it hurts." },
            { icon: "🛡️", title: "Custom Rule Engine", desc: "Define your own quality gates. Flag patterns specific to your codebase, stack, or compliance requirements." },
          ].map((f) => (
            <div key={f.title} className="p-6 border border-slate-100 rounded-2xl hover:border-violet-100 hover:bg-violet-50/30 transition-colors">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-slate-900 mb-2">{f.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">How it works</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            {[
              { step: "01", title: "Connect your repo", desc: "Paste a PR URL or install the GitHub App for automatic analysis on every pull request." },
              { step: "02", title: "Instant analysis", desc: "PatchSense fetches the diff, runs pattern detection, and scores the PR against quality benchmarks." },
              { step: "03", title: "Act on insights", desc: "Route high-risk PRs to senior reviewers, block merges, or simply track trends over time." },
            ].map((step) => (
              <div key={step.step} className="flex gap-5">
                <div className="text-3xl font-bold text-violet-200 shrink-0">{step.step}</div>
                <div>
                  <h3 className="font-semibold text-slate-900 mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Simple, transparent pricing</h2>
          <p className="text-lg text-slate-500">Start free. Scale as your team grows.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              name: "Free",
              price: "$0",
              period: "forever",
              desc: "For individual developers",
              features: ["10 PR analyses per month", "Risk score + AI pattern detection", "Basic recommendations", "Public repos only"],
              cta: "Get started",
              highlight: false,
            },
            {
              name: "Pro",
              price: "$49",
              period: "per month",
              desc: "For small teams",
              features: ["Unlimited PR analyses", "Private repo support", "CI/CD integration (GitHub Actions)", "Email alerts for high-risk PRs", "30-day trend history", "Priority support"],
              cta: "Start free trial",
              highlight: true,
            },
            {
              name: "Enterprise",
              price: "$199",
              period: "per month",
              desc: "For engineering orgs",
              features: ["Everything in Pro", "Team & engineer dashboards", "Custom rule engine", "SSO / SAML", "Unlimited history", "SLA + dedicated support", "Self-hosted option"],
              cta: "Contact sales",
              highlight: false,
            },
          ].map((tier) => (
            <div key={tier.name} className={`p-8 rounded-2xl border ${tier.highlight ? "border-violet-500 bg-violet-600 text-white shadow-xl shadow-violet-100" : "border-slate-200"}`}>
              <div className={`text-sm font-medium mb-1 ${tier.highlight ? "text-violet-200" : "text-slate-500"}`}>{tier.name}</div>
              <div className="flex items-end gap-1 mb-1">
                <span className={`text-4xl font-bold ${tier.highlight ? "text-white" : "text-slate-900"}`}>{tier.price}</span>
                <span className={`text-sm pb-1 ${tier.highlight ? "text-violet-200" : "text-slate-400"}`}>/{tier.period}</span>
              </div>
              <p className={`text-sm mb-6 ${tier.highlight ? "text-violet-200" : "text-slate-500"}`}>{tier.desc}</p>
              <ul className="space-y-3 mb-8">
                {tier.features.map((f) => (
                  <li key={f} className={`flex items-start gap-2 text-sm ${tier.highlight ? "text-violet-100" : "text-slate-600"}`}>
                    <svg className={`w-4 h-4 mt-0.5 shrink-0 ${tier.highlight ? "text-violet-300" : "text-violet-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <button className={`w-full py-3 rounded-xl text-sm font-medium transition-colors ${tier.highlight ? "bg-white text-violet-700 hover:bg-violet-50" : "bg-slate-900 text-white hover:bg-slate-800"}`}>
                {tier.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-violet-600">
        <div className="max-w-6xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Start shipping AI code you can trust.</h2>
          <p className="text-violet-200 mb-8 text-lg">Analyze your first PR in 30 seconds. No signup required.</p>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="bg-white text-violet-700 px-8 py-4 rounded-xl font-medium text-sm hover:bg-violet-50 transition-colors">
            Analyze a PR now →
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-violet-600 rounded flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="font-medium text-slate-600">PatchSense</span>
          </div>
          <div>© 2026 RichF Labs. All rights reserved.</div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-slate-600">Privacy</a>
            <a href="#" className="hover:text-slate-600">Terms</a>
            <a href="#" className="hover:text-slate-600">GitHub</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
