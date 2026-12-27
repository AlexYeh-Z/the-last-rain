'use strict';
const step=process.argv[2];
if(!['select','evaluate','challenge','finite','robust','drops'].includes(step))throw Error('Choose select, evaluate, challenge, finite, robust or drops.');
require('./'+step)();
