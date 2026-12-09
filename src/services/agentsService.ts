import type { Agent } from '../types';
import { storage } from './storage';

const delay = () => new Promise<void>((resolve) => setTimeout(resolve, 300));

export const agentsService = {
  async list() {
    await delay();
    return storage.agents();
  },
  async get(id: string) {
    await delay();
    return storage.agents().find((agent) => agent.id === id);
  },
  async create(agent: Agent) {
    await delay();
    storage.saveAgents([...storage.agents(), agent]);
    return agent;
  },
  async update(id: string, patch: Partial<Agent>) {
    await delay();
    const agents = storage
      .agents()
      .map((agent) => (agent.id === id ? { ...agent, ...patch } : agent));
    storage.saveAgents(agents);
    return agents.find((agent) => agent.id === id);
  },
  async remove(id: string) {
    await delay();
    storage.saveAgents(storage.agents().filter((agent) => agent.id !== id));
  },
};
