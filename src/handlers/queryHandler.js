const { askClaude, clearSession } = require('../services/claude');
const { textToSpeech } = require('../services/cartesia');

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);

const LaunchHandler = {
  canHandle(handlerInput) {
    return handlerInput.requestEnvelope.request.type === 'LaunchRequest';
  },
  async handle(handlerInput) {
    const sessionId = handlerInput.requestEnvelope.session.sessionId;
    log(`← LaunchRequest  session=${sessionId.slice(-8)}`);

    const greeting = "Hey, I'm ready. What do you want to know?";
    const filename = await textToSpeech(greeting);
    const audioUrl = `${process.env.PUBLIC_BASE_URL}/audio/${filename}`;
    log(`→ Audio: ${audioUrl}`);

    return handlerInput.responseBuilder
      .speak(`<audio src="${audioUrl}"/>`)
      .reprompt(`<audio src="${audioUrl}"/>`)
      .getResponse();
  },
};

const AskIntentHandler = {
  canHandle(handlerInput) {
    return (
      handlerInput.requestEnvelope.request.type === 'IntentRequest' &&
      handlerInput.requestEnvelope.request.intent.name === 'AskIntent'
    );
  },
  async handle(handlerInput) {
    const sessionId = handlerInput.requestEnvelope.session.sessionId;
    const slots = handlerInput.requestEnvelope.request.intent.slots;
    const query = slots?.query?.value;

    log(`← AskIntent  session=${sessionId.slice(-8)}  query="${query}"`);

    if (!query) {
      const filename = await textToSpeech("Sorry, I didn't catch that. What did you want to ask?");
      const audioUrl = `${process.env.PUBLIC_BASE_URL}/audio/${filename}`;
      return handlerInput.responseBuilder.speak(`<audio src="${audioUrl}"/>`).getResponse();
    }

    const reply = await askClaude(sessionId, query);
    log(`← Claude reply: "${reply}"`);

    const filename = await textToSpeech(reply);
    const audioUrl = `${process.env.PUBLIC_BASE_URL}/audio/${filename}`;
    log(`→ Audio: ${audioUrl}`);

    return handlerInput.responseBuilder
      .speak(`<audio src="${audioUrl}"/>`)
      .reprompt(`<audio src="${audioUrl}"/>`)
      .getResponse();
  },
};

const StopCancelHandler = {
  canHandle(handlerInput) {
    const intentName = handlerInput.requestEnvelope.request.intent?.name;
    return (
      handlerInput.requestEnvelope.request.type === 'IntentRequest' &&
      (intentName === 'AMAZON.StopIntent' || intentName === 'AMAZON.CancelIntent')
    );
  },
  handle(handlerInput) {
    log(`← StopIntent — ending session`);
    return handlerInput.responseBuilder.withShouldEndSession(true).getResponse();
  },
};

const FallbackHandler = {
  canHandle(handlerInput) {
    return (
      handlerInput.requestEnvelope.request.type === 'IntentRequest' &&
      handlerInput.requestEnvelope.request.intent.name === 'AMAZON.FallbackIntent'
    );
  },
  async handle(handlerInput) {
    log(`← FallbackIntent`);
    const filename = await textToSpeech("Just say: tell me, followed by what you want to know.");
    const audioUrl = `${process.env.PUBLIC_BASE_URL}/audio/${filename}`;
    return handlerInput.responseBuilder
      .speak(`<audio src="${audioUrl}"/>`)
      .reprompt(`<audio src="${audioUrl}"/>`)
      .getResponse();
  },
};

const SessionEndedHandler = {
  canHandle(handlerInput) {
    return handlerInput.requestEnvelope.request.type === 'SessionEndedRequest';
  },
  handle(handlerInput) {
    const req = handlerInput.requestEnvelope.request;
    const sessionId = handlerInput.requestEnvelope.session?.sessionId;
    log(`← SessionEnded  reason=${req.reason}${req.error ? '  error=' + req.error.message : ''}`);
    if (sessionId) clearSession(sessionId);
    return handlerInput.responseBuilder.getResponse();
  },
};

const ErrorHandler = {
  canHandle() {
    return true;
  },
  async handle(handlerInput, error) {
    log(`[ERROR] ${error.message}`);
    try {
      const filename = await textToSpeech('Sorry, something went wrong. Please try again.');
      const audioUrl = `${process.env.PUBLIC_BASE_URL}/audio/${filename}`;
      return handlerInput.responseBuilder.speak(`<audio src="${audioUrl}"/>`).getResponse();
    } catch (e) {
      log(`[ERROR] Cartesia also failed: ${e.message}`);
      return handlerInput.responseBuilder
        .speak('<speak>Sorry, something went wrong.</speak>')
        .getResponse();
    }
  },
};

module.exports = { LaunchHandler, AskIntentHandler, StopCancelHandler, FallbackHandler, SessionEndedHandler, ErrorHandler };
