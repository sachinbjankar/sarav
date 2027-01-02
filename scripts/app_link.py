"""Adds the Gulal Play Store link to every post text (YouTube, Instagram, Facebook), once, above the hashtags."""
APP_URL = "https://play.google.com/store/apps/details?id=in.sachivapps.sarav"
LINE = f"📲 गुलाल ॲप डाउनलोड करा: {APP_URL}"


def with_link(text, limit=None):
    text = (text or "").rstrip()
    if "id=in.sachivapps.sarav" in text:
        return text[:limit] if limit else text
    lines = text.split("\n")
    i = next((k for k, l in enumerate(lines) if l.lstrip().startswith("#")), None)
    head, tail = (text, "") if i is None else ("\n".join(lines[:i]).rstrip(), "\n".join(lines[i:]))
    if limit:  # never cut the link itself
        head = head[:max(0, limit - len(LINE) - len(tail) - 4)].rstrip()
    out = "\n\n".join(x for x in (head, LINE, tail) if x)
    return out[:limit] if limit else out
