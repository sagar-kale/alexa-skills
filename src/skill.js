const Alexa = require('ask-sdk-core');
const { LaunchHandler, AskIntentHandler, StopCancelHandler, FallbackHandler, SessionEndedHandler, ErrorHandler } = require('./handlers/queryHandler');

const skill = Alexa.SkillBuilders.custom()
  .addRequestHandlers(
    LaunchHandler,
    AskIntentHandler,
    StopCancelHandler,
    FallbackHandler,
    SessionEndedHandler
  )
  .addErrorHandlers(ErrorHandler)
  .create();

module.exports = skill;
