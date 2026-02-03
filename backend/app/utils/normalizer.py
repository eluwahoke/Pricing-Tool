
def normalize_input(data: dict) -> dict:
    """
    Flattens nested input structures from the frontend.
    Example: {'country': {'label': 'Kenya', 'value': 'kenya'}} → {'country': 'Kenya'}
    """
    normalized = {}
    for key, val in data.items():
        if isinstance(val, dict):
            # Use 'label' if available, else 'value'
            normalized[key] = val.get('label') or val.get('value')
        else:
            normalized[key] = val
    return normalized
