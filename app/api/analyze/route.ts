import { NextRequest, NextResponse } from "next/server";

interface PRFile {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch?: string;
}

function detectAIPatterns(files: PRFile[]): { score: number; signals: string[] } {
  const signals: string[] = [];
  let score = 0;

  const allPatch = files.map(f => f.patch || "").join("\n");

  // Signal 1: Excessive inline comments (AI loves to comment everything)
  const commentLines = (allPatch.match(/^\+\s*\/\//gm) || []).length;
  const addedLines = (allPatch.match(/^\+/gm) || []).length;
  if (addedLines > 0 && commentLines / addedLines > 0.15) {
    score += 20;
    signals.push(`High comment density (${Math.round(commentLines/addedLines*100)}% of added lines are comments)`);
  }

  // Signal 2: TODO/FIXME markers
  const todoCount = (allPatch.match(/\+.*\b(TODO|FIXME|NOTE|HACK|XXX)\b/gi) || []).length;
  if (todoCount > 2) {
    score += 15;
    signals.push(`${todoCount} TODO/FIXME markers (AI often defers edge cases)`);
  }

  // Signal 3: Generic error handling
  const genericErrors = (allPatch.match(/\+.*(console\.error|console\.log)\s*\(\s*['"](error|err|Error)/gi) || []).length;
  if (genericErrors > 1) {
    score += 10;
    signals.push("Generic error logging patterns detected");
  }

  // Signal 4: Very large single-file changes
  const maxFileChange = files.length > 0 ? Math.max(...files.map(f => f.changes)) : 0;
  if (maxFileChange > 200) {
    score += 15;
    signals.push(`Large monolithic change (${maxFileChange} lines in one file)`);
  }

  // Signal 5: Placeholder variable names
  const placeholders = (allPatch.match(/\+.*(example|placeholder|sample|dummy|fake|mock|temp)\w*/gi) || []).length;
  if (placeholders > 3) {
    score += 10;
    signals.push(`Placeholder naming patterns found (${placeholders} instances)`);
  }

  // Signal 6: Over-engineered abstractions
  const abstractionWords = (allPatch.match(/\+.*(interface|abstract|utility|helper|util|service|manager|handler|processor|controller)\w*/gi) || []).length;
  if (abstractionWords > 5) {
    score += 10;
    signals.push("Excessive abstraction layer naming (classic AI over-engineering)");
  }

  return { score: Math.min(score, 100), signals };
}

function calculateRiskScore(files: PRFile[], aiScore: number): { score: number; level: string; factors: string[] } {
  const factors: string[] = [];
  let riskScore = 0;

  const totalChanges = files.reduce((s, f) => s + f.changes, 0);
  const totalFiles = files.length;

  if (totalChanges > 500) {
    riskScore += 30;
    factors.push(`Very large PR (${totalChanges} lines) — harder to review thoroughly`);
  } else if (totalChanges > 200) {
    riskScore += 15;
    factors.push(`Large PR (${totalChanges} lines) — review fatigue risk`);
  }

  if (totalFiles > 15) {
    riskScore += 20;
    factors.push(`High file count (${totalFiles} files) — broad surface area`);
  } else if (totalFiles > 7) {
    riskScore += 10;
    factors.push(`Multiple files modified (${totalFiles} files)`);
  }

  if (aiScore > 50) {
    riskScore += 25;
    factors.push("High AI pattern score — elevated review scrutiny recommended");
  } else if (aiScore > 25) {
    riskScore += 10;
    factors.push("Moderate AI pattern indicators detected");
  }

  const totalDeletions = files.reduce((s, f) => s + f.deletions, 0);
  const totalAdditions = files.reduce((s, f) => s + f.additions, 0);
  if (totalDeletions > 0 && totalAdditions / totalDeletions > 5) {
    riskScore += 15;
    factors.push("Heavy addition-to-deletion ratio (possible AI rewrite)");
  }

  const score = Math.min(riskScore, 100);
  const level = score >= 60 ? "high" : score >= 30 ? "medium" : "low";

  return { score, level, factors };
}

export async function POST(req: NextRequest) {
  try {
    const { prUrl } = await req.json();

    if (!prUrl) {
      return NextResponse.json({ error: "PR URL is required" }, { status: 400 });
    }

    const match = prUrl.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
    if (!match) {
      return NextResponse.json({ error: "Invalid GitHub PR URL. Expected: https://github.com/owner/repo/pull/123" }, { status: 400 });
    }

    const [, owner, repo, prNumber] = match;

    const headers: Record<string, string> = {
      "Accept": "application/vnd.github.v3+json",
      "User-Agent": "PatchSense/1.0",
    };

    const prRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`, { headers });
    if (!prRes.ok) {
      if (prRes.status === 404) return NextResponse.json({ error: "PR not found. Make sure the repo is public and the PR exists." }, { status: 404 });
      return NextResponse.json({ error: `GitHub API error: ${prRes.status}` }, { status: 500 });
    }
    const prData = await prRes.json();

    const filesRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}/files?per_page=100`, { headers });
    if (!filesRes.ok) {
      return NextResponse.json({ error: "Could not fetch PR files" }, { status: 500 });
    }
    const files: PRFile[] = await filesRes.json();

    const aiPatterns = detectAIPatterns(files);
    const risk = calculateRiskScore(files, aiPatterns.score);

    const totalChanges = files.reduce((s, f) => s + f.changes, 0);
    const totalAdditions = files.reduce((s, f) => s + f.additions, 0);
    const totalDeletions = files.reduce((s, f) => s + f.deletions, 0);

    return NextResponse.json({
      pr: {
        title: prData.title,
        author: prData.user?.login,
        state: prData.state,
        url: prData.html_url,
        createdAt: prData.created_at,
      },
      stats: {
        filesChanged: files.length,
        linesAdded: totalAdditions,
        linesRemoved: totalDeletions,
        totalChanges,
      },
      aiPatternScore: aiPatterns.score,
      aiSignals: aiPatterns.signals,
      riskScore: risk.score,
      riskLevel: risk.level,
      riskFactors: risk.factors,
      recommendation: risk.score >= 60
        ? "High risk — request thorough line-by-line review and automated testing before merge."
        : risk.score >= 30
        ? "Moderate risk — ensure key logic paths are covered by tests. AI assistance likely."
        : "Lower risk — standard review process appropriate.",
      analyzedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: "Analysis failed. Check the URL and try again." }, { status: 500 });
  }
}
