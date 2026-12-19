"""The nineteen YourUpskill courses, in journey order: everyday life first, the boardroom last (the landing's journey
and the course lists draw from this). Every course is free for now ("free": True); the Stripe gate comes later.

Each course is its own Anvil app. Fifteen live on a yourupskill.com subdomain (https://<key>.yourupskill.com); three
keep the domain they already had (parapeet.com, spokenmiles.com, topameal.com), and the hub lists that domain. Short
addresses on the hub (yourupskill.com/<key> and yourupskill.com/<alias>) are answered by server_code/Redirects.py,
which keeps the same keys, aliases and domains: tools/testing/test_server.py fails if the two lists drift apart.
"""

DOMAIN = "yourupskill.com"

TRACKS = [
    ("all", "All courses"),
    ("everyday", "Speak, sing, cook and love"),
    ("life", "Money and service"),
    ("tech", "Build and test"),
    ("lead", "Lead and sell"),
]

# home: None = lives at <key>.yourupskill.com; a domain = keeps its own domain
COURSES = [
    {"key": "powerpipes", "alias": "sing", "name": "PowerPipes", "track": "everyday", "free": True, "home": None,
     "topic": "Singing in tune",
     "line": "A singing game: hit the notes on a 40-stop road trip across America. Nothing is recorded.",
     "who": "Beginners who think they can't sing, and karaoke and choir singers"},
    {"key": "parapeet", "alias": "phrases", "name": "Parapeet", "track": "everyday", "free": True, "home": "parapeet.com",
     "topic": "French, Spanish and Italian",
     "line": "Everyday phrases in ten moods, from your boss to your partner, in short swipe lessons.",
     "who": "Adults who know some of the language (about A2 to B2)"},
    {"key": "sayback", "alias": "drive", "name": "Spoken Miles", "track": "everyday", "free": True, "home": "spokenmiles.com",
     "topic": "Languages in the car",
     "line": "Hands-free 45-minute audio lessons: hear it in English, say it out loud in Spanish, French or Italian.",
     "who": "Drivers who want to speak a new language"},
    {"key": "topameal", "alias": "dinner", "name": "Topameal", "track": "everyday", "free": True, "home": "topameal.com",
     "topic": "Weeknight dinners",
     "line": "A week of one-pan dinners over rice, pasta or potatoes, with one shopping list.",
     "who": "Busy people tired of deciding what's for dinner"},
    {"key": "twoinlove", "alias": "love", "name": "Twoinlove", "track": "everyday", "free": True, "home": None,
     "topic": "Relationships",
     "line": "Untangle what keeps going wrong, box old hurts, and grow together with small weekly habits.",
     "who": "Adults 25 and over in any kind of couple"},
    {"key": "masterinvestor", "alias": "invest", "name": "Master Investor", "track": "life", "free": True, "home": None,
     "topic": "Investing",
     "line": "From first fund to quant: valuation, DCF, risk, trading and backtesting.",
     "who": "Beginners and self-directed investors"},
    {"key": "businessbuddy", "alias": "business", "name": "Business Buddy", "track": "life", "free": True, "home": None,
     "topic": "Starting a small business",
     "line": "Permits, taxes, real costs and a launch plan for a small business in Montréal.",
     "who": "People opening a one- or two-person business in Montréal"},
    {"key": "cafguide", "alias": "caf", "name": "CAF Guide", "track": "life", "free": True, "home": None,
     "topic": "Canadian Armed Forces",
     "line": "Unofficial flashcards on ranks, structure, training, history and acronyms.",
     "who": "Recruits, applicants and the curious"},
    {"key": "aiexpert", "alias": "ai", "name": "AI Expert", "track": "tech", "free": True, "home": None,
     "topic": "AI engineering",
     "line": "RAG, agents, evals, security and LLMOps, with labs and incident files.",
     "who": "Engineers moving into AI product work"},
    {"key": "qamastery", "alias": "qa", "name": "QA Mastery", "track": "tech", "free": True, "home": None,
     "topic": "Testing and quality",
     "line": "Automation, flaky tests, testing AI features, security and accessibility.",
     "who": "Testers, SDETs and QA leads"},
    {"key": "jevbuddy", "alias": "jev", "name": "Jev Buddy", "track": "tech", "free": True, "home": None,
     "topic": "AI decision models",
     "line": "Typed answers with calibrated probabilities: code, use cases, a playground and costs.",
     "who": "Developers building routing and decision steps"},
    {"key": "osinty", "alias": "osint", "name": "Osinty", "track": "tech", "free": True, "home": None,
     "topic": "Open-source intelligence",
     "line": "OSINT the way investigators use it: lessons, fictional case files, a field kit.",
     "who": "Hobbyists and aspiring private investigators"},
    {"key": "productexpert", "alias": "product", "name": "Product Expert", "track": "lead", "free": True, "home": None,
     "topic": "Product leadership",
     "line": "Strategy, experiments, metrics, pricing, the P&L and executive influence.",
     "who": "Product managers aiming at director"},
    {"key": "dealcraft", "alias": "deals", "name": "Dealcraft", "track": "lead", "free": True, "home": None,
     "topic": "Business development",
     "line": "Prospecting, discovery, proposals, negotiation, contracts and partnerships.",
     "who": "Founders, BD reps and account executives"},
    {"key": "innovationlead", "alias": "innovation", "name": "Innovation Lead", "track": "lead", "free": True, "home": None,
     "topic": "Strategy and innovation lead",
     "line": "RFPs, business cases, AI hype vs impact and the executive room, in English or in French.",
     "who": "Pre-sales, solution architects and forward-deployed engineers"},
    {"key": "salesobjections", "alias": "objections", "name": "Sales Objections Trainer", "track": "lead", "free": True, "home": None,
     "topic": "Handling objections",
     "line": "1,000 voiced B2B objections. Hear the buyer, record your answer, compare.",
     "who": "AEs, SDRs and founders who sell"},
    {"key": "marguru", "alias": "marketing", "name": "Marguru", "track": "lead", "free": True, "home": None,
     "topic": "Marketing with AI",
     "line": "Copy-ready AI prompts for ads, Maps, SEO and content, in agency order.",
     "who": "Small business owners who do their own marketing"},
    {"key": "mrbigstage", "alias": "speaking", "name": "MrBigStage", "track": "lead", "free": True, "home": None,
     "topic": "Public speaking",
     "line": "Rehearse on a VR or on-screen stage and get coached on pace, pauses and eye contact.",
     "who": "Anyone with a talk, pitch, toast or interview coming up"},
    {"key": "csuitecoach", "alias": "csuite", "name": "C-Suite Coach", "track": "lead", "free": True, "home": None,
     "topic": "Executive leadership",
     "line": "Real business cases, boardroom challenges and drills, with certificates.",
     "who": "Current and aspiring CEOs, CFOs, COOs, CTOs and CMOs"},
]


# a course whose subdomain is not its key; same map in server_code/Redirects.py
SUBDOMAIN = {"innovationlead": "innovation"}


def subdomain(key):
    return "%s.%s" % (SUBDOMAIN.get(key, key), DOMAIN)


def address(course):
    """Where a course lives, without https://: its own domain, or <key>.yourupskill.com."""
    return course["home"] or subdomain(course["key"])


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
    """Rows for the RepeatingPanels: the course plus its ladder number, address (split for the rung) and hub link."""
    out = []
    for i, c in enumerate(COURSES):
        if track != "all" and c["track"] != track:
            continue
        row = dict(c)
        key = str(c["key"])
        sub = address(c)
        head, tail = sub.split(".", 1)
        row.update(rung=str(i + 1), sub=sub, sub_head=head, sub_tail="." + tail, go="/" + key,
                   track_name=track_name(str(c["track"])), badge="Free for now" if c["free"] else "")
        out.append(row)
    return out
