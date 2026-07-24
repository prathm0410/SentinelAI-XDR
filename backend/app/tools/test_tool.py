from backend.app.tools.base_tool import BaseTool


class TestTool(BaseTool):
    name = "TestTool"
    description = "Temporary test tool"
    version = "1.0"

    async def initialize(self):
        pass

    async def execute(self, input_data):
        return {"status": "ok"}

    async def validate(self, result):
        return True

    async def cleanup(self):
        pass