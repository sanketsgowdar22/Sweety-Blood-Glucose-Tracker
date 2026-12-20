# Run from repository root after all screenshots exist in docs/assets/:
#   python docs/report/build_report.py
# Requires XeLaTeX (MiKTeX or TeX Live) with Times New Roman and Consolas fonts installed.
# Generates a temporary report.tex in the system temp directory and compiles:
#   docs/report/Sweety_Blood_Glucose_Tracker.pdf

from __future__ import annotations

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
ASSETS_DIR = ROOT_DIR / "docs" / "assets"
OUTPUT_PDF = ROOT_DIR / "docs" / "report" / "Sweety_Blood_Glucose_Tracker.pdf"

SCREENSHOT_PAGES = [
    (
        ("screen1-login.png", "Figure 3: Sweety Login page demonstrating clean email and password credential fields, accessible form labels, and direct navigation to new account registration."),
        ("screen2-readings-day-rail.png", "Figure 4: Readings Day Rail displaying the four chronological daily meal slots, inline entry actions, glucose status badges, and day-to-day navigation controls."),
        "0.30\\textheight",
    ),
    (
        ("screen3-dialog-validation.png", "Figure 5: Native HTML dialog Add Reading form demonstrating inline server-driven validation error feedback and automatic focus targeting on invalid fields."),
        ("screen4-reports-cards.png", "Figure 6: Glucose Reports view presenting the Daily slot breakdown alongside Month-to-date and Previous-month ReportCard summaries with visual RangeBar indicators."),
        "0.33\\textheight",
    ),
    (
        ("screen5-reports-chart.png", "Figure 7: Recharts multi-slot trend LineChart illustrating distinct marker shapes per meal slot, the 70--180 mg/dl general reference band, and the range toggle."),
        ("screen6-history-pagination.png", "Figure 8: Paginated Reading History page (/history?page=1) grouping readings chronologically by date with URL-synchronized Previous and Next navigation controls."),
        "0.33\\textheight",
    ),
]


def tex_path(path: Path) -> str:
    return path.resolve().as_posix()


def image_box(filename: str, width_spec: str, height_spec: str, placeholder_w: str = r"0.86\textwidth") -> str:
    img_file = ASSETS_DIR / filename
    if img_file.exists():
        return rf"\includegraphics[width={width_spec},height={height_spec},keepaspectratio]{{{tex_path(img_file)}}}"
    return (
        rf"\fbox{{\parbox{{{placeholder_w}}}{{\centering\vspace{{1.0cm}}"
        rf"\textit{{Missing asset: {filename}}}\vspace{{1.0cm}}}}}}"
    )


def cover_thumb(filename: str) -> str:
    img_file = ASSETS_DIR / filename
    if img_file.exists():
        inner = rf"\includegraphics[width=0.45\textwidth,height=0.27\textheight,keepaspectratio]{{{tex_path(img_file)}}}"
    else:
        inner = rf"\parbox{{0.44\textwidth}}{{\centering\vspace{{1.2cm}}\textit{{{filename}}}\vspace{{1.2cm}}}}"
    return rf"\fcolorbox{{SweetyRule}}{{white}}{{{inner}}}"


def figure_block(filename: str, caption: str, width_spec: str, height_spec: str) -> str:
    graphic = image_box(filename, width_spec, height_spec, placeholder_w=width_spec)
    return (
        "\\begin{center}\n"
        "\\begin{minipage}{\\textwidth}\n"
        "\\centering\n"
        f"{graphic}\n"
        f"\\captionof{{figure}}{{{caption}}}\n"
        "\\end{minipage}\n"
        "\\end{center}\n"
    )


def stacked_screenshot_page(
    top: tuple[str, str],
    bottom: tuple[str, str],
    img_height: str,
) -> str:
    t_file, t_cap = top
    b_file, b_cap = bottom
    return (
        figure_block(t_file, t_cap, r"0.86\textwidth", img_height)
        + "\\vspace{1.2em}\n"
        + figure_block(b_file, b_cap, r"0.86\textwidth", img_height)
        + "\\clearpage\n"
    )


LATEX_TEMPLATE = r"""\documentclass[12pt,a4paper]{article}

\usepackage[a4paper,margin=2.54cm,headheight=16pt]{geometry}
\usepackage{fontspec}
\setmainfont{Times New Roman}
\setmonofont{Consolas}

\usepackage{setspace}
\onehalfspacing

\usepackage{graphicx}
\usepackage{xcolor}
\usepackage{listings}
\usepackage{booktabs}
\usepackage{tabularx}
\usepackage{array}
\usepackage{enumitem}
\usepackage{titlesec}
\usepackage{caption}
\usepackage{fancyhdr}
\usepackage[hidelinks]{hyperref}

\definecolor{SweetyInk}{HTML}{1A2240}
\definecolor{SweetyBrand}{HTML}{3B3FB5}
\definecolor{SweetyShade}{HTML}{F2F4F8}
\definecolor{SweetyRule}{HTML}{D9DEEA}

\emergencystretch=1.5em

\titleformat{\section}
  {\fontsize{16}{20}\bfseries\raggedright\color{SweetyInk}}
  {\thesection.}{0.5em}{}
\titlespacing*{\section}{0pt}{6pt}{6pt}

\titleformat{name=\section,numberless}
  {\fontsize{16}{20}\bfseries\raggedright\color{SweetyInk}}
  {}{0pt}{}
\titlespacing*{name=\section,numberless}{0pt}{6pt}{6pt}

\titleformat{\subsection}
  {\fontsize{14}{17}\bfseries\raggedright\color{SweetyInk}}
  {\thesubsection}{0.5em}{}
\titlespacing*{\subsection}{0pt}{8pt}{4pt}

\titleformat{name=\subsection,numberless}
  {\fontsize{14}{17}\bfseries\raggedright\color{SweetyInk}}
  {}{0pt}{}
\titlespacing*{name=\subsection,numberless}{0pt}{8pt}{4pt}

\captionsetup{
  font={small,singlespacing},
  labelformat=empty,
  justification=raggedright,
  singlelinecheck=false,
  skip=4pt
}

\setlist[itemize]{
  leftmargin=1.5em,
  itemsep=3pt,
  topsep=3pt,
  parsep=0pt
}

\lstset{
  basicstyle=\ttfamily\fontsize{10}{12}\selectfont,
  backgroundcolor=\color{SweetyShade},
  frame=single,
  rulecolor=\color{SweetyRule},
  framesep=6pt,
  xleftmargin=4pt,
  xrightmargin=4pt,
  breaklines=true,
  columns=fullflexible,
  keepspaces=true,
  showstringspaces=false
}

\pagestyle{empty}
\renewcommand{\contentsname}{Contents}
\setcounter{tocdepth}{2}

\setlength{\parindent}{0pt}
\setlength{\parskip}{4.5pt}

\begin{document}

% Page 1: Cover Page (unnumbered, no header, no footer)
\thispagestyle{empty}
\vspace*{1.8cm}
\begin{center}
{\fontsize{24}{30}\bfseries\color{SweetyInk} Sweety -- Blood Glucose Tracker (MERN + PostgreSQL)\par}
\vspace{2.4cm}
\setlength{\fboxsep}{4pt}
\setlength{\fboxrule}{0.6pt}
__COVER_LEFT__\hfill __COVER_RIGHT__
\end{center}
\vspace*{\fill}
\clearpage

% Page 2: Contents Page (unnumbered, no header, no footer)
\thispagestyle{empty}
\addtocontents{toc}{\protect\thispagestyle{empty}}
\begin{singlespace}
\tableofcontents
\end{singlespace}
\clearpage

% Running Header & Footer begin ONLY on Page 3
\pagestyle{fancy}
\fancyhf{}
\fancyhead[L]{\small\color{SweetyInk}Sweety -- Blood Glucose Tracker}
\fancyfoot[C]{\thepage}
\renewcommand{\headrulewidth}{0.4pt}
\renewcommand{\footrulewidth}{0pt}
\setcounter{page}{3}

% Section 1 (Page 3: full-page 1.1 Introduction; Page 4: 1.2 Objectives)
\section{Introduction \& Objective}

\subsection{Introduction}

Consistent self-monitoring of blood glucose (SMBG) is a cornerstone of day-to-day diabetes management. Patients and caregivers commonly record readings across recurring daily checkpoints---upon waking before breakfast (fasting) and after primary meals---to observe how diet, medication, and activity affect glycemic stability over time. Despite how routine this workflow is, many individuals still rely on paper notebooks, phone notes, or generic spreadsheets that provide no structural guardrails against mistyped values, missing meal-slot labels, duplicate entries for the same meal, or accidental logging under future dates. Without consistent structure, computing reliable multi-week trends or comparing current progress against a prior calendar month becomes manual and error-prone.

A subtle but critical failure mode in web-based health trackers is calendar date drift across timezones. When a client logs a plain calendar date such as \texttt{2026-10-15}, naive conversion between browser \texttt{Date} objects, JSON timestamps, and database \texttt{DATE} columns can silently shift a reading backward or forward by one day near midnight UTC. Similarly, computing monthly summaries without strict calendar boundaries---such as rolling back from January to the prior December or handling empty periods without coercing missing averages to zero---can distort clinical summaries and mislead users reviewing their own logs.

\textbf{Sweety -- Blood Glucose Tracker} addresses these problems with a focused, full-stack web application built on Express 4, PostgreSQL 16, React 18, and Docker Compose. At its core, Sweety separates each registered user's readings behind authenticated JWT endpoints and enforces a deterministic validation pipeline on every create and update request: values must be whole integers between \texttt{40} and \texttt{600 mg/dl}, slots are restricted to four daily checkpoints (\texttt{MORNING\_\allowbreak FASTING}, \texttt{AFTER\_\allowbreak BREAKFAST}, \texttt{AFTER\_\allowbreak LUNCH}, \texttt{AFTER\_\allowbreak DINNER}), future calendar dates relative to \texttt{APP\_\allowbreak TIMEZONE} (\texttt{Asia/\allowbreak Kolkata}) are rejected, and PostgreSQL constraints guarantee at most four readings and one entry per slot per day.

Beyond data integrity, Sweety turns logged measurements into clear, actionable visual summaries. The React frontend pairs an accessible Day Rail for daily entry with a paginated reading history and a Reports dashboard that computes daily, month-to-date, and previous-calendar-month statistics (\texttt{count}, \texttt{highest}, \texttt{lowest}, and one-decimal \texttt{average}) directly in PostgreSQL alongside an interactive multi-slot Recharts trend chart. Every component is containerized for one-command reproducibility and backed by automated server integration tests, frontend React Testing Library suites, and GitHub Actions CI.

\clearpage

\subsection{Objectives}

The primary engineering objectives of Sweety are structured around security, data integrity, analytical clarity, and reproducible verification:

\begin{itemize}\raggedright
  \item \textbf{Secure Multi-User Authentication and Isolation:} Implement per-user registration and login using \texttt{bcrypt} password hashing (10 salt rounds) and 7-day HS256 JSON Web Tokens (\texttt{jsonwebtoken}), ensuring every query filters by authenticated \texttt{user\_\allowbreak id} and returns \texttt{404 Not Found} on cross-user access to prevent ID probing.
  \item \textbf{Deterministic Server-Side Validation and Timezone Integrity:} Enforce a strict first-failure-wins validation pipeline (\texttt{value} required $\rightarrow$ valid \texttt{YYYY-MM-DD} date $\rightarrow$ valid meal slot $\rightarrow$ \texttt{40--600 mg/dl} integer $\rightarrow$ non-future date $\rightarrow$ max 4/day $\rightarrow$ unique slot) backed by PostgreSQL \texttt{CHECK}/\texttt{UNIQUE} constraints and \texttt{pg.types.\allowbreak setTypeParser(1082, v => v)} to eliminate timezone date shifts.
  \item \textbf{Accurate Reporting and Accessible Visualization:} Deliver daily, month-to-date, and previous-calendar-month summaries (\texttt{count}, \texttt{highest}, \texttt{lowest}, 1-decimal \texttt{average}, \texttt{null} on empty periods) via parameterized SQL alongside a Recharts multi-slot trend chart featuring distinct marker shapes, a \texttt{70--180 mg/dl} general reference band, and an accessible table toggle.
  \item \textbf{Reproducible Deployment and Automated Verification:} Containerize PostgreSQL 16, the Express API (with transactional SQL migrations on startup), and an Nginx-served React 18 SPA under Docker Compose, verified continuously by Vitest + Supertest server tests, Vitest + RTL client tests, and GitHub Actions CI.
\end{itemize}

\clearpage

% Section 2
\section{Tools and Methodology}

\subsection{Technology Stack and Verified Versions}

All package, runtime, and container versions below are verified directly from \texttt{server/\allowbreak package.json}, \texttt{client/\allowbreak package.json}, Dockerfiles, and \texttt{.github/\allowbreak workflows/\allowbreak ci.yml}:

\begin{singlespace}
\begin{center}
\begin{minipage}{\textwidth}
\renewcommand{\arraystretch}{1.35}
\setlength{\tabcolsep}{5pt}
\small
\begin{tabularx}{\textwidth}{@{} >{\raggedright\arraybackslash}p{2.7cm} >{\raggedright\arraybackslash}p{3.9cm} >{\raggedright\arraybackslash}p{2.4cm} >{\raggedright\arraybackslash}X @{}}
\toprule
\textbf{Layer} & \textbf{Technology / Package} & \textbf{Version} & \textbf{Role in Sweety} \\
\midrule
Runtime \& Proxy & Node.js (\texttt{node:22-slim}), Nginx & 22 LTS / Alpine & API runtime, Vite build, SPA static hosting \\
Database & PostgreSQL (\texttt{postgres:16}) & 16 & Relational persistence (\texttt{users}, \texttt{readings}, migrations) \\
Containers & Docker Compose & v2 & Orchestrates \texttt{db:5433}, \texttt{server:4000}, \texttt{client:5173} \\
Backend API & \texttt{express}, \texttt{pg}, \texttt{cors}, \texttt{dotenv} & \texttt{\textasciicircum4.21.2}, \texttt{\textasciicircum8.13.3} & REST routing, raw SQL (\texttt{\$1}), OID 1082 date parser \\
Auth \& Crypto & \texttt{bcrypt}, \texttt{jsonwebtoken} & \texttt{\textasciicircum5.1.1}, \texttt{\textasciicircum9.0.2} & 10-round password hashing, 7-day HS256 JWTs \\
Frontend SPA & \texttt{react}, \texttt{react-router-dom}, \texttt{axios} & \texttt{\textasciicircum18.3.1}, \texttt{\textasciicircum6.28.0} & UI components, protected routes, Bearer client \\
Charts \& Icons & \texttt{recharts}, \texttt{lucide-react} & \texttt{\textasciicircum3.11.3}, \texttt{\textasciicircum1.94.0} & Multi-slot trend chart, accessible icons \\
Build \& Tests & \texttt{vite}, \texttt{vitest}, \texttt{supertest}, RTL & \texttt{\textasciicircum5.4.11}, \texttt{\textasciicircum3.x} & Bundling, API integration, component tests \\
IDE \& CI & Antigravity IDE, GitHub Actions & --- & Spec-driven PR workflow (\texttt{\#1--\#18}) \& CI \\
\bottomrule
\end{tabularx}
\end{minipage}
\end{center}
\end{singlespace}

\subsection{Engineering Methodology}

Sweety was built incrementally following \texttt{docs/\allowbreak build/\allowbreak BUILD.md} and \texttt{BUILD\_\allowbreak EXTENDED.md} across 18 squashed pull requests (\texttt{PR \#1} to \texttt{PR \#18}). Backend endpoints follow a four-layer architecture (\textbf{route $\rightarrow$ controller $\rightarrow$ service $\rightarrow$ PostgreSQL}) with pure validators and date utilities isolated for unit testing.

__FIG1__
\vspace{0.6em}
__FIG2__

\clearpage

% Section 3
\section{Implementation}

\subsection{Database Design and Versioned Migrations}

The schema in \texttt{server/\allowbreak db/\allowbreak migrations/\allowbreak 001\_\allowbreak initial.sql} enforces core invariants directly in PostgreSQL: \texttt{users} defines a case-insensitive unique index \texttt{users\_\allowbreak email\_\allowbreak unique ON users (lower(email))}, while \texttt{readings} enforces \texttt{slot CHECK (...)} across the four meal slots, \texttt{value CHECK (value BETWEEN 40 AND 600)}, a composite unique constraint \texttt{UNIQUE (user\_\allowbreak id, reading\_\allowbreak date, slot)}, and index \texttt{readings\_\allowbreak user\_\allowbreak date (user\_\allowbreak id, reading\_\allowbreak date)}. Versioned runner \texttt{server/\allowbreak db/\allowbreak migrate.js} records applied files in \texttt{schema\_\allowbreak migrations} inside database transactions and executes automatically on Docker container boot and in Vitest \texttt{globalSetup}.

\subsection{Authentication, Validation, and Date Handling}

\texttt{authService.js} normalizes emails, enforces a minimum 8-character password, hashes with \texttt{bcrypt} (10 salt rounds), and signs 7-day JWTs. \texttt{requireAuth} attaches \texttt{req.user = \{ id \}}, and every reading or report query filters by \texttt{user\_\allowbreak id = \$1}; cross-user access returns \texttt{404 Not Found} to prevent ID probing. Pure input checks in \texttt{server/\allowbreak src/\allowbreak validators/\allowbreak readingValidator.js} execute in strict first-failure-wins order before database cap/slot checks in \texttt{readingService.js}:

\begin{singlespace}
\begin{lstlisting}
export function validateReadingInput(input = {}, todayStr) {
  const { value, date, slot } = input;
  if (value === undefined || value === null || (typeof value === 'string' && value.trim() === ''))
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a glucose value.', 'value');
  if (!isValidDateString(date))
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a date.', 'date');
  if (typeof slot !== 'string' || !SLOT_VALUES.includes(slot))
    throw new AppError(400, 'VALIDATION_ERROR', 'Please select a time slot.', 'slot');
  const parsedValue = Number(typeof value === 'string' ? value.trim() : value);
  if (!Number.isInteger(parsedValue) || parsedValue < MIN_VALUE || parsedValue > MAX_VALUE)
    throw new AppError(400, 'VALIDATION_ERROR', 'Value must be between 40 and 600 mg/dl.', 'value');
  if (date > todayStr)
    throw new AppError(400, 'VALIDATION_ERROR', 'Date cannot be in the future.', 'date');
  return { date, slot, value: parsedValue };
}
\end{lstlisting}
\end{singlespace}

To prevent \texttt{node-postgres} from converting \texttt{DATE} values into local-timezone JavaScript \texttt{Date} objects that shift across UTC midnight, \texttt{server/\allowbreak src/\allowbreak db.js} registers \texttt{pg.types.\allowbreak setTypeParser(1082, (value) => value)} at startup. \texttt{server/\allowbreak src/\allowbreak utils/\allowbreak dates.js} resolves ``today'' in \texttt{APP\_\allowbreak TIMEZONE} (\texttt{Asia/\allowbreak Kolkata}) and validates calendar dates via UTC round-trips.

\subsection{Reports SQL, React Day Rail, and Docker}

\texttt{reportService.js} computes period statistics directly in PostgreSQL (\texttt{COUNT(*)::int}, \texttt{MAX}, \texttt{MIN}, \texttt{ROUND(AVG(value)::numeric, 1)}), returning \texttt{null} stats on empty periods, and aggregates daily slot maps via \texttt{json\_\allowbreak object\_\allowbreak agg(slot, value)} for \texttt{GET /api/\allowbreak reports/\allowbreak chart}.

The React 18 UI implements a Day Rail (\texttt{Readings.jsx} and \texttt{SlotRow.jsx}), a native \texttt{<dialog>} modal (\texttt{ReadingForm.jsx}) that focuses invalid controls from \texttt{error.field}, URL-paginated \texttt{History.jsx}, and \texttt{Reports.jsx} with \texttt{RangeBar} and a Recharts multi-slot \texttt{LineChart} (\texttt{ReadingsChart.jsx}) offering distinct marker shapes and a table-view toggle. Target ranges shown in the UI such as 70--180 mg/dl are general display references and not medical advice, and because the application stores health data, production deployment would require a formal privacy and compliance review. Docker Compose (\texttt{docker/\allowbreak docker-compose.yml}) orchestrates \texttt{postgres:16}, \texttt{node:22-slim}, and \texttt{nginx:alpine} with SPA routing fallback.

\clearpage

% Section 4
\section{Results and Output}

\subsection{Application Screenshots}

__SCREENSHOT_PAGES__
__MOBILE__

\clearpage

\subsection{Verified API and Automated Test Results (2026-12-20)}

\vspace{0.5em}
\begin{singlespace}
\begin{center}
\begin{minipage}{\textwidth}
\renewcommand{\arraystretch}{1.45}
\setlength{\tabcolsep}{5pt}
\captionof{table}{Table 1: Key live API test cases verified against the running Docker stack on 2026-12-20 (14 representative cases; all 29 captured responses appear in \texttt{PROJECT\_\allowbreak REPORT.md}).}
\footnotesize
\begin{tabularx}{\textwidth}{@{} >{\raggedright\arraybackslash}p{2.5cm} >{\raggedright\arraybackslash}p{3.2cm} >{\raggedright\arraybackslash}p{3.7cm} >{\raggedright\arraybackslash}X c @{}}
\toprule
\textbf{Test} & \textbf{Input} & \textbf{Expected output} & \textbf{Actual output} & \textbf{Result} \\
\midrule
Register User A & \texttt{POST /api/\allowbreak auth/\allowbreak register} valid body & 201 \texttt{\{ user, token \}} & 201 \texttt{user.id: 5} + JWT token & Pass \\
Duplicate email & \texttt{POST /api/\allowbreak auth/\allowbreak register} uppercase User A email & 409 \texttt{CONFLICT} (\texttt{field: "email"}) & 409 \texttt{CONFLICT} (\texttt{field: "email"}) & Pass \\
Wrong password & \texttt{POST /api/\allowbreak auth/\allowbreak login} invalid password & 401 \texttt{INVALID\_\allowbreak CREDENTIALS} & 401 \texttt{INVALID\_\allowbreak CREDENTIALS} & Pass \\
Missing token & \texttt{GET /api/\allowbreak readings} without header & 401 \texttt{UNAUTHORIZED} & 401 \texttt{UNAUTHORIZED} & Pass \\
Empty value & \texttt{POST /api/\allowbreak readings} \texttt{value: ""} & 400 \texttt{"Please enter a glucose value."} & 400 \texttt{VALIDATION\_\allowbreak ERROR} (\texttt{value}) & Pass \\
Invalid value & \texttt{POST /api/\allowbreak readings} \texttt{39}, \texttt{601}, \texttt{100.5}, \texttt{"abc"} & 400 \texttt{"Value must be between 40 and 600 mg/dl."} & 400 \texttt{VALIDATION\_\allowbreak ERROR} (\texttt{value}) & Pass \\
Boundary values & \texttt{POST /api/\allowbreak readings} \texttt{40} and \texttt{600} mg/dl & 201 created rows & 201 \texttt{id: 198} (40), \texttt{id: 199} (600) & Pass \\
Future date & \texttt{POST /api/\allowbreak readings} \texttt{date: "2099-01-01"} & 400 \texttt{"Date cannot be in the future."} & 400 \texttt{VALIDATION\_\allowbreak ERROR} (\texttt{date}) & Pass \\
Today accepted & \texttt{POST /api/\allowbreak readings} \texttt{date: "2026-12-20"} & 201 created row & 201 \texttt{id: 200}, \texttt{value: 105} & Pass \\
Duplicate slot & \texttt{POST /api/\allowbreak readings} repeat \texttt{AFTER\_\allowbreak BREAKFAST} & 409 \texttt{DUPLICATE\_\allowbreak SLOT} (\texttt{slot}) & 409 \texttt{DUPLICATE\_\allowbreak SLOT} (\texttt{slot}) & Pass \\
Fifth reading & \texttt{POST /api/\allowbreak readings} 5th on \texttt{2026-10-10} & 409 \texttt{MAX\_\allowbreak READINGS\_\allowbreak PER\_\allowbreak DAY} & 409 \texttt{MAX\_\allowbreak READINGS\_\allowbreak PER\_\allowbreak DAY} & Pass \\
User isolation & \texttt{PUT /api/\allowbreak readings/198} User B token & 404 \texttt{NOT\_\allowbreak FOUND} & 404 \texttt{"Reading not found."} & Pass \\
Daily report & \texttt{GET /api/\allowbreak reports/\allowbreak daily} \texttt{2026-10-15} & 200 \texttt{count:3, hi:145, lo:80, avg:115.3} & 200 \texttt{count:3, hi:145, lo:80, avg:115.3} & Pass \\
Monthly / empty & \texttt{GET /api/\allowbreak reports/\allowbreak monthly} \texttt{2026-01-10} & 200 \texttt{2025-12-01..31}, \texttt{null} stats & 200 \texttt{count: 0}, \texttt{null} stats & Pass \\
\bottomrule
\end{tabularx}
\end{minipage}
\end{center}
\end{singlespace}

\vspace{1em}

\begin{singlespace}
\begin{center}
\begin{minipage}{\textwidth}
\renewcommand{\arraystretch}{1.45}
\setlength{\tabcolsep}{5pt}
\captionof{table}{Table 2: Automated Vitest suites and Vite production build verified on 2026-12-20.}
\small
\begin{tabularx}{\textwidth}{@{} >{\raggedright\arraybackslash}p{2.9cm} >{\raggedright\arraybackslash}p{4.6cm} c >{\raggedright\arraybackslash}X @{}}
\toprule
\textbf{Suite / Check} & \textbf{Test Files} & \textbf{Result} & \textbf{Coverage Scope} \\
\midrule
Server (\texttt{vitest run}) & 6 files (\texttt{auth}, \texttt{dates}, \texttt{migrate}, \texttt{readings}, \texttt{readingValidator}, \texttt{reports}) & 42 / 42 & Auth, date math, migrations, CRUD/validation order, pagination, isolation, reports SQL \\
Client (\texttt{vitest run}) & 4 files (\texttt{ReadingForm}, \texttt{utils}, \texttt{ReportCard}, \texttt{ProtectedRoute}) & 13 / 13 & Accessible labels, max-date guard, server errors, empty states, chart transform \\
Client Build (\texttt{vite build}) & Production bundle (\texttt{client/\allowbreak dist}) & Passed & ES module bundling and static asset compilation \\
\bottomrule
\end{tabularx}
\end{minipage}
\end{center}
\end{singlespace}

\clearpage

% Unnumbered Conclusion
\section*{Conclusion}
\addcontentsline{toc}{section}{Conclusion}

Sweety delivers an end-to-end, containerized blood glucose tracker with deterministic server-side validation, strict per-user isolation, accessible UI controls, and automated CI checks. Two notable engineering challenges were resolved during development:

\begin{itemize}\raggedright
  \item \textbf{Date-format and timezone drift:} PostgreSQL \texttt{DATE} values initially risked shifting across UTC midnight when parsed by \texttt{node-postgres}. Registering \texttt{pg.types.\allowbreak setTypeParser(1082, v => v)}, computing ``today'' in \texttt{APP\_\allowbreak TIMEZONE} (\texttt{Asia/\allowbreak Kolkata}), and validating calendar strings via UTC round-trips eliminated off-by-one-day bugs across the API, database, and UI.
  \item \textbf{CI Node.js compatibility:} During GitHub Actions setup (\texttt{PR \#17}), newer \texttt{jsdom} releases failed under Node 20. Pinning \texttt{jsdom \textasciicircum26.1.0} and standardizing \texttt{.github/\allowbreak workflows/\allowbreak ci.yml} and both \texttt{docker/\allowbreak *.Dockerfile} images on Node 22 restored clean, reproducible builds and tests.
\end{itemize}

\subsection*{Key Learnings and Unimplemented Scope}

Enforcing domain invariants in both pure service validators and PostgreSQL constraints prevents subtle concurrency issues, while keeping React form labels and server validation messages locked enables accessible, non-brittle React Testing Library verification.

\textbf{Not implemented:} Consistent with the prioritized roadmap in \texttt{docs/\allowbreak build/\allowbreak BUILD\_\allowbreak EXTENDED.md}, \textbf{BullMQ daily reminders}, \textbf{Redis report caching}, and the \textbf{Doctor role} were not implemented in this release.

\clearpage

% Unnumbered References
\section*{References}
\addcontentsline{toc}{section}{References}

\begin{itemize}\raggedright
  \item Express 4 Documentation: \url{https://expressjs.com/}
  \item PostgreSQL 16 Documentation: \url{https://www.postgresql.org/docs/16/}
  \item node-postgres (\texttt{pg}) Documentation: \url{https://node-postgres.com/}
  \item React 18 Documentation: \url{https://react.dev/}
  \item Vite Documentation: \url{https://vite.dev/}
  \item Recharts Documentation: \url{https://recharts.org/}
  \item Vitest Documentation: \url{https://vitest.dev/}
  \item Docker Documentation: \url{https://docs.docker.com/}
  \item JSON Web Tokens (RFC 7519): \url{https://datatracker.ietf.org/doc/html/rfc7519}
  \item \texttt{bcrypt} Package Documentation: \url{https://www.npmjs.com/package/bcrypt}
\end{itemize}

\clearpage

% Unnumbered Appendix
\section*{Appendix}
\addcontentsline{toc}{section}{Appendix}

\textbf{Author:} Sanket S Gowdar \quad | \quad \textbf{Licence:} MIT Licence \quad | \quad \textbf{GitHub:} \url{https://github.com/sanketsgowdar22/Sweety-Blood-Glucose-Tracker}

\vspace{0.8em}

\begin{singlespace}
\begin{center}
\begin{minipage}{\textwidth}
\renewcommand{\arraystretch}{1.35}
\setlength{\tabcolsep}{5pt}
\small
\begin{tabularx}{\textwidth}{@{} l >{\raggedright\arraybackslash}p{4.8cm} >{\raggedright\arraybackslash}X @{}}
\toprule
\textbf{PR} & \textbf{Branch} & \textbf{Summary} \\
\midrule
\#1--\#2 & \texttt{chore/\allowbreak project-setup}, \texttt{feature/\allowbreak backend-foundation} & Repo structure, Express app, \texttt{pg} OID 1082 fix, schema \& migrate \\
\#3--\#5 & \texttt{feature/\allowbreak auth}, \texttt{readings-crud}, \texttt{reports} & JWT/bcrypt auth, reading validation/CRUD, daily/MTD/monthly reports \\
\#6--\#8 & \texttt{feature/\allowbreak frontend-auth}, \texttt{readings}, \texttt{reports} & React 18 SPA, Axios client, protected routes, initial UI views \\
\#9--\#11 & \texttt{feature/\allowbreak docker}, \texttt{readme-final}, \texttt{db-migrations} & Docker Compose stack, final README, versioned SQL migrations \\
\#12--\#15 & \texttt{ui-polish}, \texttt{ui-reports-states}, \texttt{pagination}, \texttt{chart} & Design tokens, Day Rail, dialogs, History pagination, Recharts chart \\
\#16--\#18 & \texttt{frontend-rtl}, \texttt{github-actions-ci}, \texttt{organize-docs} & Client RTL tests (13), Node 22 CI workflow, organized \texttt{docs/} \\
\bottomrule
\end{tabularx}
\end{minipage}
\end{center}
\end{singlespace}

\end{document}
"""


def build_latex_source() -> str:
    cover_left = cover_thumb("screen2-readings-day-rail.png")
    cover_right = cover_thumb("screen5-reports-chart.png")

    fig1 = figure_block(
        "fig1-architecture.png",
        "Figure 1: System architecture showing the React 18 + Vite client, Nginx container, Express 4 API pipeline, and PostgreSQL 16 database.",
        r"0.90\textwidth",
        r"0.25\textheight",
    )
    fig2 = figure_block(
        "fig2-validation-flow.png",
        "Figure 2: Server-side validation order (readingValidator.js and readingService.js) before PostgreSQL persistence.",
        r"0.90\textwidth",
        r"0.25\textheight",
    )
    screenshot_pages = "".join(
        stacked_screenshot_page(top, bottom, h) for top, bottom, h in SCREENSHOT_PAGES
    )
    mobile_fig = figure_block(
        "screen7-mobile-readings.png",
        "Figure 9: Responsive 390 px mobile layout of the Readings Day Rail displaying touch-friendly meal-slot rows and persistent bottom navigation.",
        r"0.42\textwidth",
        r"0.45\textheight",
    )

    return (
        LATEX_TEMPLATE
        .replace("__COVER_LEFT__", cover_left)
        .replace("__COVER_RIGHT__", cover_right)
        .replace("__FIG1__", fig1)
        .replace("__FIG2__", fig2)
        .replace("__SCREENSHOT_PAGES__", screenshot_pages)
        .replace("__MOBILE__", mobile_fig)
    )


def main() -> int:
    OUTPUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    xelatex_bin = shutil.which("xelatex")
    if not xelatex_bin:
        print("Error: xelatex not found on PATH.", file=sys.stderr)
        return 1

    latex_src = build_latex_source()
    with tempfile.TemporaryDirectory(prefix="sweety_report_") as tmpdir:
        tmp_path = Path(tmpdir)
        tex_file = tmp_path / "report.tex"
        tex_file.write_text(latex_src, encoding="utf-8")

        for pass_num in (1, 2):
            result = subprocess.run(
                [xelatex_bin, "-interaction=nonstopmode", "-halt-on-error", str(tex_file)],
                cwd=tmp_path,
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            if result.returncode != 0:
                print(f"xelatex pass {pass_num} failed:\n{result.stdout}\n{result.stderr}", file=sys.stderr)
                return result.returncode

        compiled_pdf = tmp_path / "report.pdf"
        if not compiled_pdf.exists():
            print("Error: compiled report.pdf was not produced.", file=sys.stderr)
            return 1

        shutil.copy2(compiled_pdf, OUTPUT_PDF)
        print(f"Compiled {OUTPUT_PDF}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
