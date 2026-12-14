// Local proof harness only; no signing, private keys or RPC access.
import { compileLocalWugnot, compileLocalWrapAndSend, compileLocalDokimiAndWugnot } from '../packages/core/local-recipe.ts';
const [signer,mode]=process.argv.slice(2);
if(!['fail','success','composition-fail','composition-success','dokimi-fail','dokimi-success'].includes(mode)) throw new Error('Unsupported proof mode');
const compositional=mode.startsWith('composition-'), dokimi=mode.startsWith('dokimi-');
const input={network:'dev',signer,startingWugnot:compositional?'1000':'0',wrapUgnot:'1000',maxHeight:'999999'};
const plan=compositional?compileLocalWrapAndSend({...input,recipient:'g14a0y9a64dugh3l7hneshdxr4w0rfkkww9ls35p',recipientStartingUgnot:'0',sendUgnot:'1'}):dokimi?compileLocalDokimiAndWugnot({...input,startingCount:0,title:'MOTIVE local test',hypothesis:'A labelled local-only test',metric:'conversion',control:'baseline',variant:'candidate',direction:'increase',target:'1',minSample:10}):compileLocalWugnot(input);
if(mode.endsWith('fail')) plan.messages.at(-1).args[2]=compositional?'3000':'2000';
console.log(JSON.stringify(plan.messages));
