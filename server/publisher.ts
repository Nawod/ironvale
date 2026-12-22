/** Sends the next round of player views only once the last one was handled.
 * A server that falls behind skips stale views instead of queueing them. */
export class Publisher{
 private waiting=false;private owed=false;
 constructor(private send:()=>void){}
 publish(){if(this.waiting){this.owed=true;return;}this.waiting=true;this.send();}
 seen(){this.waiting=false;if(this.owed){this.owed=false;this.publish();}}
}
