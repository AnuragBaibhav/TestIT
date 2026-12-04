const orchestratorAgent = require('../orchestrator/orchestrator.agent');
const questionBankService = require('../../services/questionBank.service');

const MCP_TOOLS = {
  'agent.evaluate_turn': async (args) => orchestratorAgent.processCandidateTurn(args),
  'question_bank.retrieve': async (args) => questionBankService.findAdaptiveQuestion(args)
};

async function invokeMcpTool(toolName, args) {
  const handler = MCP_TOOLS[toolName];
  if (!handler) throw new Error(`Unknown MCP tool: ${toolName}`);
  return handler(args);
}

module.exports = { MCP_TOOLS, invokeMcpTool };
