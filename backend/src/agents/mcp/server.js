const { invokeMcpTool, MCP_TOOLS } = require('./toolRegistry');

function listRegisteredTools() {
  return Object.keys(MCP_TOOLS);
}

module.exports = { invokeMcpTool, listRegisteredTools };
