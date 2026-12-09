"""The thirteen YourUpskill courses, in ladder order (the landing's ladder and course list draw from this).

Each course is its own Anvil app on its own subdomain: https://<key>.yourupskill.com. Short addresses on the hub
(yourupskill.com/<key> and yourupskill.com/<alias>) are answered by server_code/Redirects.py, which keeps the same
keys and aliases: tools/testing/test_server.py fails if the two lists drift apart.
"""

DOMAIN = "yourupskill.com"

TRACKS = [
    ("all", "All courses"),
    ("lead", "Lead and sell"),
    ("tech", "Build and test"),
    ("life", "Money and service"),
]

COURSES = [
    {"key": "csuitecoach", "alias": "csuite", "name": "C-Suite Coach", "track": "lead", "free": False,
     "topic": "Executive leadership",
     "line": "Real business cases, boardroom challenges and drills, with certificates.",
     "who": "Current and aspiring CEOs, CFOs, COOs, CTOs and CMOs"},
    {"key": "productexpert", "alias": "product", "name": "Product Expert", "track": "lead", "free": True,
     "topic": "Product leadership",
     "line": "Strategy, experiments, metrics, pricing, the P&L and executive influence.",
     "who": "Product managers aiming at director"},
    {"key": "dealcraft", "alias": "deals", "name": "Dealcraft", "track": "lead", "free": True,
     "topic": "Business development",
     "line": "Prospecting, discovery, proposals, negotiation, contracts and partnerships.",
     "who": "Founders, BD reps and account executives"},
    {"key": "salesobjections", "alias": "objections", "name": "Sales Objections Trainer", "track": "lead", "free": False,
     "topic": "Handling objections",
     "line": "1,000 voiced B2B objections. Hear the buyer, record your answer, compare.",
     "who": "AEs, SDRs and founders who sell"},
    {"key": "marguru", "alias": "marketing", "name": "Marguru", "track": "lead", "free": False,
     "topic": "Marketing with AI",
     "line": "Copy-ready AI prompts for ads, Maps, SEO and content, in agency order.",
     "who": "Small business owners who do their own marketing"},
    {"key": "mrbigstage", "alias": "speaking", "name": "MrBigStage", "track": "lead", "free": False,
     "topic": "Public speaking",
     "line": "Rehearse on a VR or on-screen stage and get coached on pace, pauses and eye contact.",
     "who": "Anyone with a talk, pitch, toast or interview coming up"},
    {"key": "aiexpert", "alias": "ai", "name": "AI Expert", "track": "tech", "free": True,
     "topic": "AI engineering",
     "line": "RAG, agents, evals, security and LLMOps, with labs and incident files.",
     "who": "Engineers moving into AI product work"},
    {"key": "qamastery", "alias": "qa", "name": "QA Mastery", "track": "tech", "free": True,
     "topic": "Testing and quality",
     "line": "Automation, flaky tests, testing AI features, security and accessibility.",
     "who": "Testers, SDETs and QA leads"},
    {"key": "osinty", "alias": "osint", "name": "Osinty", "track": "tech", "free": False,
     "topic": "Open-source intelligence",
     "line": "OSINT the way investigators use it: lessons, fictional case files, a field kit.",
     "who": "Hobbyists and aspiring private investigators"},
    {"key": "jevbuddy", "alias": "jev", "name": "Jev Buddy", "track": "tech", "free": True,
     "topic": "AI decision models",
     "line": "Typed answers with calibrated probabilities: code, use cases, a playground and costs.",
     "who": "Developers building routing and decision steps"},
    {"key": "masterinvestor", "alias": "invest", "name": "Master Investor", "track": "life", "free": True,
     "topic": "Investing",
     "line": "From first fund to quant: valuation, DCF, risk, trading and backtesting.",
     "who": "Beginners and self-directed investors"},
    {"key": "cafguide", "alias": "caf", "name": "CAF Guide", "track": "life", "free": False,
     "topic": "Canadian Armed Forces",
     "line": "Unofficial flashcards on ranks, structure, training, history and acronyms.",
     "who": "Recruits, applicants and the curious"},
    {"key": "businessbuddy", "alias": "business", "name": "Business Buddy", "track": "life", "free": True,
     "topic": "Starting a small business",
     "line": "Permits, taxes, real costs and a launch plan for a small business in Montréal.",
     "who": "People opening a one- or two-person business in Montréal"},
]


def subdomain(key):
    return "%s.%s" % (key, DOMAIN)


def track_name(track):
    return dict(TRACKS).get(track, "")


def find(word):
    """A course by key or alias (case-insensitive), or None."""
    word = (word or "").strip().lower()
    for c in COURSES:
        if word in (c["key"], c["alias"]):
            return c
    return None


def items(track="all"):
    """Rows for the RepeatingPanels: the course plus its ladder number, address and hub link."""
    out = []
    for i, c in enumerate(COURSES):
        if track != "all" and c["track"] != track:
            continue
        row = dict(c)
        key = str(c["key"])
        row.update(rung=str(i + 1), sub=subdomain(key), go="/" + key, track_name=track_name(str(c["track"])),
                   badge="Free" if c["free"] else "")
        out.append(row)
    return out
