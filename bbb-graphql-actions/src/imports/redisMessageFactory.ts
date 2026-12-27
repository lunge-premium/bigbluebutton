import { RedisMessage } from "../types";
import {ValidationError} from "../types/ValidationError";

const VALID_ACTION_NAME = /^[a-zA-Z0-9_-]+$/;

export const redisMessageFactory = {
  async buildMessage(sessionVariables: Record<string, unknown>, actionName: string, input: Record<string, unknown>): Promise<RedisMessage> {
    if (!VALID_ACTION_NAME.test(actionName)) {
      throw new ValidationError(`Invalid action name`, 400);
    }

    try {
      const action = await import(`../actions/${actionName}`);
      return action.default(sessionVariables, input);
    } catch (error) {
      if (error instanceof ValidationError) {
        console.error('Error importing or executing action "%s":', actionName, error.message);
        console.debug(sessionVariables);
        console.debug(input);
      } else {
        console.error('Error importing or executing action "%s":', actionName, error);
      }
      throw error;
    }
  },
};
