const ENCRYPTED_BOT_TOKENS={0:`{"salt": "yEAxCPn6kYXOqEdAsZubWQ==", "iv": "jrJJawyLMndOnCd4", "ciphertext": "+3Vcob/hOKqcuRXoPGIaCz0/Zdosp2HGwfpD5iN+M90egzBY1V16I3JaqKvpGONKSYc3GANSFsgFCsLVZii04syoLjpXU1jA9Y+dQFQiuXcxfXyg4L8Cow=="}`};
const PROXY="https://botcord-api.fiaguhop137.workers.dev";
const chatBoxDiv=document.getElementById("chatbox");
async function decrypt(encrypted,password){
    const data=JSON.parse(encrypted);
    const salt=Uint8Array.from(atob(data.salt),c=>c.charCodeAt(0));
    const iv=Uint8Array.from(atob(data.iv),c=>c.charCodeAt(0));
    const ciphertext=Uint8Array.from(atob(data.ciphertext),c=>c.charCodeAt(0));
    const passwordBytes=new TextEncoder().encode(password);
    const passwordKey=await crypto.subtle.importKey("raw",passwordBytes,"PBKDF2",false,["deriveKey"]);
    const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},passwordKey,{name:"AES-GCM",length:256},false,["decrypt"]);
    const plaintext = await crypto.subtle.decrypt({name:"AES-GCM",iv},key,ciphertext);
    return new TextDecoder().decode(plaintext);
};
let TOKEN;
async function initialize(bot,password){
    if(!(bot in ENCRYPTED_BOT_TOKENS)){throw new Error("Unknown bot ID");}
    TOKEN=await decrypt(ENCRYPTED_BOT_TOKENS[bot],password);
    return connect();
};
let lastAuthor=null;
let lastMessageTime=null;
function read(message){
    const messageTime=new Date(message.timestamp);
    const sameAuthor=lastAuthor===message.author.username;
    const sameMinute=lastMessageTime&&lastMessageTime.getUTCFullYear()===messageTime.getUTCFullYear()&&lastMessageTime.getUTCMonth()===messageTime.getUTCMonth()&&lastMessageTime.getUTCDate()===messageTime.getUTCDate()&&lastMessageTime.getUTCHours()===messageTime.getUTCHours()&&lastMessageTime.getUTCMinutes()===messageTime.getUTCMinutes();
    if(!sameAuthor||!sameMinute){
        const authorSpan=document.createElement("span");
        authorSpan.className="author";
        authorSpan.textContent=message.author.username;
        chatBoxDiv.appendChild(authorSpan);
    };
    const messageSpan=document.createElement("span");
    messageSpan.className="message";
    messageSpan.textContent=message.content;
    chatBoxDiv.appendChild(messageSpan);
    chatBoxDiv.appendChild(document.createElement("br"));
    lastAuthor=message.author.username;
    lastMessageTime=messageTime;
};
async function write(message,channel){
    if(!TOKEN){
        try{
            const creds=JSON.parse(localStorage.getItem("bot-creds"));
            await initialize(0,creds);
            document.getElementById("init-button").style.display="none";
            document.getElementById("init").textContent="Automatically Initialized.";
        }catch(error){
            throw new Error("Bot not initialized");
        };
    };
    if(typeof message!=="string"||!message.length||message.length>2000){throw new Error("Invalid message content");};
    channel=String(channel);
    if(!/^\d+$/.test(channel)){throw new Error("Invalid channel ID");};
    const response=await fetch(`${PROXY}/channels/${channel}/messages`,{method:"POST",headers:{"Authorization":`Bot ${TOKEN}`,"Content-Type":"application/json"},body:JSON.stringify({content:message})});
    if(!response.ok){throw new Error(`HTTP ${response.status}: ${await response.text()}`);};
    return response.json();
};
async function connect(){
    const ws=new WebSocket("wss://gateway.discord.gg/?v=10&encoding=json");
    let heartbeat;
    ws.onmessage=event=>{
        const packet=JSON.parse(event.data);
        if(packet.op===10){
            console.log("Gateway HELLO received; identifying...");
            heartbeat=setInterval(()=>{ws.send(JSON.stringify({ op:1,d:null}));},packet.d.heartbeat_interval);
            ws.send(JSON.stringify({op:2,d:{token:TOKEN,intents:37377,properties: {os:"linux",browser:"botcord",device:"botcord"}}}));
        };
        if(packet.t==="MESSAGE_CREATE"){read(packet.d);};
        if(packet.t==="READY"){console.log("Ready:",packet.d.user.username);};
    };
    ws.onclose=()=>clearInterval(heartbeat);
    ws.onopen=()=>console.log("WebSocket connected");
    ws.onerror=error=>console.error("Discord WebSocket error:",error);
    return ws;
};
const initDiv=document.createElement("div");
initDiv.id="init";
chatBoxDiv.appendChild(initDiv);
initDiv.innerHTML="<button id='init-button'>Initialize</button>";
document.getElementById("init-button").onclick=async()=>{
    initDiv.textContent="Initializing...";
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    try{
        let creds;
        if(localStorage.getItem("bot-creds")){creds=JSON.parse(localStorage.getItem("bot-creds"));}else{
            creds=prompt("Please enter credentials");
            localStorage.setItem("bot-creds",JSON.stringify(creds));
        };
        const init=await initialize(0,creds);
        console.log(init);
        initDiv.textContent=`Initialized.`;
    }catch(error){
        console.error(error);
        initDiv.textContent=`Initialization failed: ${error.message}`;
    };
};
const channelSelector=document.getElementById("channel-selector");
const channelID=document.getElementById("channel-id");
let channelId=channelID.value;
channelSelector.onchange=()=>{
    channelId=channelSelector.value;
    channelID.value=channelId;
};
const messageInput=document.getElementById("input");
let sending=false;
messageInput.addEventListener("keydown",async event=>{
    if(sending){return;};
    sending=true;
    if(event.key==="Enter"&&event.target===messageInput){
        event.preventDefault();
        const message=messageInput.value;
        if(!message.length){return;};
        try{
            await write(message,channelId);
            messageInput.value="";
        }catch(error){
            console.error(error);
            alert(`Failed to send message: ${error.message}`);
        };
    };
    sending=false;
});