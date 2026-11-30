const express=require("express"); const http=require("http"); const {Server}=require("socket.io");
const app=express(); const server=http.createServer(app); const io=new Server(server);
app.use(express.static("public")); const rooms={};
io.on("connection",s=>{
 s.on("join",({room,name})=>{room=(room||"").trim().toUpperCase();name=(name||"لاعب").slice(0,20);if(!room)return;
 if(!rooms[room])rooms[room]={players:[],round:null,scores:{},answers:{},votes:{},host:null};
 const r=rooms[room]; if(r.players.length>=2&&!r.players.some(p=>p.id===s.id)){s.emit("roomError","الغرفة مكتملة");return}
 if(!r.players.some(p=>p.id===s.id)){r.players.push({id:s.id,name});r.scores[name]=r.scores[name]||0;if(!r.host)r.host=s.id;}
 s.join(room);s.data.room=room;s.data.name=name;io.to(room).emit("roomState",state(room));
 });
 s.on("startRound",({type,card})=>{const room=s.data.room;if(!room||rooms[room]?.host!==s.id)return;const r=rooms[room];r.round={type,card,started:Date.now()};r.answers={};r.votes={};io.to(room).emit("round",r.round);});
 s.on("answer",({answer})=>{const room=s.data.room;if(!room)return;const r=rooms[room];r.answers[s.data.name]=answer;io.to(room).emit("answersState",r.answers);});
 s.on("vote",({choice})=>{const room=s.data.room;if(!room)return;rooms[room].votes[s.data.name]=choice;io.to(room).emit("votesState",rooms[room].votes);});
 s.on("score",({who,delta})=>{const room=s.data.room;if(!room||rooms[room].host!==s.id)return;const r=rooms[room];r.scores[who]=(r.scores[who]||0)+delta;io.to(room).emit("roomState",state(room));});
 s.on("reveal",()=>{const room=s.data.room;if(room&&rooms[room].host===s.id)io.to(room).emit("revealState",{answers:rooms[room].answers,votes:rooms[room].votes,scores:rooms[room].scores});});
 s.on("next",()=>{const room=s.data.room;if(room&&rooms[room].host===s.id){rooms[room].round=null;io.to(room).emit("round",null);}});
 s.on("disconnect",()=>{const room=s.data.room;if(room&&rooms[room]){rooms[room].players=rooms[room].players.filter(p=>p.id!==s.id);if(rooms[room].host===s.id)rooms[room].host=rooms[room].players[0]?.id||null;io.to(room).emit("roomState",state(room));if(!rooms[room].players.length)delete rooms[room];}});
});
function state(room){const r=rooms[room];return {players:r.players.map(p=>p.name),scores:r.scores,host:r.host};}
server.listen(process.env.PORT||3000,()=>console.log("Game server ready"));