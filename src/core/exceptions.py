class HiringPanelError(Exception):
    pass


class ParseError(HiringPanelError):
    pass


class LLMAPIError(HiringPanelError):
    pass


class AgentEvaluationError(HiringPanelError):
    pass


class DebateError(HiringPanelError):
    pass
