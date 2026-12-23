import Phaser from 'phaser';
import { advancePopulation, createPopulationState, restorePopulationState, type PopulationState } from '../external/ggl-space/space-people';

const SAVE = 'super-hub-life:save:v1';
const WORLD = { width: 1800, height: 1200 };
type EventRecord = { day: number; title: string; detail: string };

/** Isolated LIFE first-playable slice. Independent of GGL Space and GameShell saves. */
export class SuperHubLifeScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Container;
  private character!: Phaser.GameObjects.Graphics;
  private aura!: Phaser.GameObjects.Graphics;
  private facing = new Phaser.Math.Vector2(1, 0);
  private joystick = new Phaser.Math.Vector2();
  private target: Phaser.Math.Vector2 | null = null;
  private pointerId: number | null = null;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private speed = 185;
  private money = 120;
  private food = 0;
  private nutrition = 100;
  private day = 1;
  private elapsed = 0;
  private population = 840;
  private development = 0;
  private shiftDone = false;
  private powers = false;
  private flying = false;
  private starvingMinutes = 0;
  private dead = false;
  private history: EventRecord[] = [];
  private populationModel: PopulationState = createPopulationState(0x4d455453, 60, 0);
  private panel?: Phaser.GameObjects.Container;
  private hud!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private stick!: Phaser.GameObjects.Arc;
  private knob!: Phaser.GameObjects.Arc;
  private controls: Phaser.GameObjects.Container[] = [];
  private beam?: Phaser.GameObjects.Graphics;

  constructor() { super('SuperHubLifeScene'); }

  create() {
    this.restore();
    this.cameras.main.setBackgroundColor('#9dc77d');
    this.drawTown();
    this.player = this.makePlayer(490, 720).setDepth(30);
    this.character = this.player.list[1] as Phaser.GameObjects.Graphics;
    this.aura = this.add.graphics().setDepth(29);
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cameras.main.startFollow(this.player, true, .09, .09);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,SHIFT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.createHud(); this.createTouchControls(); this.layoutHud();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.panel || this.hudArea(p.x, p.y)) return;
      const worldPoint = this.cameras.main.getWorldPoint(p.x, p.y);
      this.target = new Phaser.Math.Vector2(worldPoint.x, worldPoint.y);
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layoutHud, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layoutHud, this);
      this.save(); this.controls.forEach(c => c.destroy()); this.panel?.destroy(true);
    });
    this.record('Arrived in Metsi Town', 'A new day begins in this fictional Botswana-inspired town.');
    this.toastMessage(this.shiftDone ? 'Welcome back. Your LIFE progress is saved on this device.' : 'Morning! Your phone has an ordinary office job lead.');
    window.dispatchEvent(new Event('admin-hub-games:game-ready'));
  }

  update(time: number, delta: number) {
    if (!this.player || this.panel || this.dead) return;
    let x = this.joystick.x, y = this.joystick.y;
    if (Math.abs(x) < .01 && Math.abs(y) < .01) {
      if (this.cursors.left.isDown || this.keys.A.isDown) x--;
      if (this.cursors.right.isDown || this.keys.D.isDown) x++;
      if (this.cursors.up.isDown || this.keys.W.isDown) y--;
      if (this.cursors.down.isDown || this.keys.S.isDown) y++;
    }
    if (!x && !y && this.target) {
      x = this.target.x - this.player.x; y = this.target.y - this.player.y;
      if (Math.hypot(x, y) < 10) { this.target = null; x = y = 0; }
    }
    if (Math.abs(x) > .01 || Math.abs(y) > .01) {
      const length = Math.hypot(x, y) || 1; this.facing.set(x / length, y / length);
      const factor = this.flying ? 2.1 : (this.keys.SHIFT.isDown ? 1.5 : 1);
      const step = this.speed * factor * delta / 1000;
      this.player.x = Phaser.Math.Clamp(this.player.x + x / length * step, 36, WORLD.width - 36);
      this.player.y = Phaser.Math.Clamp(this.player.y + y / length * step, 72, WORLD.height - 42);
      if (this.target && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.target.x, this.target.y) < 12) this.target = null;
    }
    if (Phaser.Input.Keyboard.JustDown(this.interactKey)) this.interact();
    this.character.setScale(this.facing.x < -.12 ? -1 : 1, 1);
    this.aura.clear();
    if (this.powers) {
      this.aura.fillStyle(this.flying ? 0x77e9f4 : 0xffd96a, .14).fillEllipse(this.player.x, this.player.y - (this.flying ? 10 : 0), 58, 72);
      if (this.flying) this.player.y -= Math.sin(time / 150) * .16;
    }
    this.advance(delta); this.updateHud();
  }

  private interact() {
    if (this.panel) return;
    const spots = [
      ['HOME', 490, 720], ['OFFICE', 930, 410], ['GROCERY', 1260, 730], ['COMMUNITY', 720, 920],
    ] as Array<[string, number, number]>;
    const near = spots.map(s => ({ name: s[0], d: Phaser.Math.Distance.Between(this.player.x, this.player.y, s[1], s[2]) })).sort((a,b)=>a.d-b.d)[0];
    if (!near || near.d > 110) { this.toastMessage('Get closer to HOME, OFFICE, GROCERY or COMMUNITY CENTRE.'); return; }
    if (near.name === 'OFFICE') this.jobPanel();
    if (near.name === 'HOME') this.open('HOME · DAY ' + this.day, 'Nutrition: ' + Math.round(this.nutrition) + '%. Check your phone for work or rest to begin another day.', [
      { label: this.shiftDone ? 'REST · NEXT DAY' : 'PHONE · ACCEPT JOB', run: () => { this.close(); if (this.shiftDone) { this.day++; this.nutrition = Math.max(0, this.nutrition - 10); this.toastMessage('You rested. A new day starts.'); } else this.jobPanel(); } }, { label: 'CLOSE', run: () => this.close() },
    ]);
    if (near.name === 'GROCERY') this.open('METSI GROCERY', 'Wallet: BWP ' + this.money + ' · Food packs: ' + this.food + '. Food restores nutrition.', [
      { label: 'BUY FOOD PACK · BWP 35', run: () => this.buyFood() }, { label: 'LEAVE SHOP', run: () => this.close() },
    ]);
    if (near.name === 'COMMUNITY') this.open('METSI COMMUNITY CENTRE', 'Population: ' + this.population.toLocaleString() + ' residents · Development stage ' + this.development + '. People, households and town history evolve over time.', [
      { label: 'CONTRIBUTE · BWP 50', run: () => this.contribute() }, { label: 'POPULATION & HISTORY', run: () => this.showHistory() }, { label: 'CLOSE', run: () => this.close() },
    ]);
  }

  private jobPanel() {
    if (this.shiftDone) { this.toastMessage('Your work shift is already complete. Explore with your powers.'); return; }
    this.open('YOUR FIRST WORK SHIFT', 'A boring office job: filing, emails and coffee. Fast-forward the eight-hour shift to finish the day.', [
      { label: 'ACCEPT SHIFT · BWP 650', run: () => this.finishShift() }, { label: 'NOT NOW', run: () => this.close() },
    ]);
  }

  private finishShift() {
    this.close(); this.shiftDone = true; this.money += 650; this.elapsed += 480;
    this.nutrition = Math.max(0, this.nutrition - 24); this.population += 4; this.development++;
    this.record('Work shift completed', 'Eight in-game hours fast-forwarded. BWP 650 earned.');
    this.powers = true; this.save();
    this.open('SOMETHING IS DIFFERENT…', 'The shift rushes past. On your way home, strange energy surges through you. New powers are added — the same town is still here.', [
      { label: 'TRY FLIGHT', run: () => { this.close(); this.flying = true; this.toastMessage('FLIGHT ON. Same movement controls, faster and floating. Tap FLIGHT to land.'); } },
      { label: 'ENTER POWERED WORLD', run: () => { this.close(); this.toastMessage('FLIGHT and EYE BEAMS unlocked. Explore the same Metsi Town.'); } },
    ]);
    this.record('Powers awakened', 'Flight and eye beams unlocked after the fast-forwarded work shift.');
  }

  private buyFood() {
    if (this.money < 35) { this.close(); this.toastMessage('Not enough money. Find work or return later.'); return; }
    this.money -= 35; this.food++; this.close(); this.record('Food purchased', 'Food pack added to the player inventory.');
    this.toastMessage('Food purchased. Tap EAT in the HUD.'); this.save();
  }
  private eat() {
    if (!this.food) { this.toastMessage('No food. Visit the grocery shop.'); return; }
    if (this.nutrition > 96) { this.toastMessage('You are already well fed. Save the food.'); return; }
    this.food--; this.nutrition = Math.min(100, this.nutrition + 58); this.record('Meal eaten', 'Nutrition restored by consuming a food pack.');
    this.toastMessage('You ate. Nutrition restored.'); this.save();
  }
  private contribute() {
    if (this.money < 50) { this.close(); this.toastMessage('You need BWP 50 to contribute.'); return; }
    this.money -= 50; this.population += 8; this.development++; this.close();
    this.record('Community project supported', 'Contribution advanced town development and wellbeing.'); this.toastMessage('Community project supported.'); this.save();
  }
  private showHistory() {
    const entries = this.history.slice(-8).reverse().map(e => 'DAY ' + e.day + ' · ' + e.title + '\n' + e.detail).join('\n\n');
    const socialModel = this.populationModel;
    const summary = 'METSI TOWN · ' + this.population.toLocaleString() + ' residents · Development stage ' + this.development + '\n' + socialModel.households.length + ' households modelled · ' + socialModel.people.filter(p => p.alive).length + ' individual residents · ' + socialModel.relationships.length + ' family/social ties tracked.\n\n';
    this.open('POPULATION DEVELOPMENT & HISTORY', summary + (entries || 'The town history starts as you play.'), [{ label: 'CLOSE HISTORY', run: () => this.close() }]);
  }
  private advance(delta: number) {
    const previous = this.elapsed, minutes = delta / 1000 * 1.5;
    this.elapsed += minutes; this.nutrition = Math.max(0, this.nutrition - minutes * .004);
    if (this.elapsed > 120 && Math.floor(this.elapsed / 120) > Math.floor(previous / 120)) {
      this.population += Math.max(1, Math.floor(this.population * .0006));
      this.record('Population grew', 'Households expanded as simulated time advanced.');
    }
    if (this.nutrition <= 0) {
      this.starvingMinutes += minutes;
      if (this.starvingMinutes >= 180 && !this.dead) this.dieFromStarvation();
      else this.toastMessage('STARVING. Find food and eat now. Death follows prolonged neglect.');
    } else this.starvingMinutes = 0;
  }

  private dieFromStarvation() {
    this.dead = true;
    this.flying = false;
    this.record('The player died', 'Prolonged starvation caused death. A recoverable checkpoint is offered in this prototype.');
    this.save();
    this.open('YOU DIED', 'Your character went too long without food. Metsi Town and its history remain. Continue from home with reduced money, or reset this LIFE save.', [
      { label: 'RECOVER AT HOME · CONTINUE', run: () => {
        this.dead = false; this.starvingMinutes = 0; this.nutrition = 45; this.money = Math.max(0, this.money - 100);
        this.day++; this.player.setPosition(490, 720); this.close();
        this.record('Recovered after death', 'The player returned home with reduced funds and restored nutrition.');
        this.toastMessage('You recovered at home. Keep food stocked.'); this.save();
      } },
      { label: 'RESET LIFE SAVE', run: () => {
        try { localStorage.removeItem(SAVE); } catch { /* optional */ }
        this.scene.restart();
      } },
    ]);
  }

  private createHud() {
    this.hud = this.add.text(12, 12, '', { fontFamily: 'Arial', fontSize: '14px', color: '#17241b', backgroundColor: '#f8f4e7', padding: { x: 9, y: 7 }, lineSpacing: 3 }).setScrollFactor(0).setDepth(80);
    this.prompt = this.add.text(this.scale.width/2, 56, '', { fontFamily: 'Arial', fontSize: '13px', color: '#fff', stroke: '#243323', strokeThickness: 4, align: 'center' }).setOrigin(.5).setScrollFactor(0).setDepth(80);
    this.toast = this.add.text(this.scale.width/2, this.scale.height-82, '', { fontFamily: 'Arial', fontSize: '14px', color: '#fff', backgroundColor: '#243323', padding: { x: 11, y: 8 }, align: 'center', wordWrap: { width: 620 } }).setOrigin(.5).setScrollFactor(0).setDepth(85);
  }
  private createTouchControls() {
    this.stick = this.add.circle(76, this.scale.height-78, 45, 0x243323, .36).setStrokeStyle(2, 0xffffff, .55).setScrollFactor(0).setDepth(90).setInteractive();
    this.knob = this.add.circle(76, this.scale.height-78, 21, 0xf4f0dc, .8).setScrollFactor(0).setDepth(91);
    this.stick.on('pointerdown', (p: Phaser.Input.Pointer) => { this.pointerId = p.id; this.moveStick(p); });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (this.pointerId === p.id) this.moveStick(p); });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => { if (this.pointerId === p.id) { this.pointerId = null; this.joystick.set(0,0); this.knob.setPosition(this.stick.x,this.stick.y); } });
    this.makeButton('ACTION',0,()=>this.interact()); this.makeButton('EAT',1,()=>this.eat()); this.makeButton('HISTORY',2,()=>this.showHistory());
    this.makeButton('FLIGHT',3,()=>{ if(!this.powers){this.toastMessage('Flight unlocks after the shift.');return;} this.flying=!this.flying; this.toastMessage(this.flying?'Flight enabled.':'Flight disabled.'); });
    this.makeButton('EYE BEAMS',4,()=>this.fireBeams());
  }
  private moveStick(p: Phaser.Input.Pointer) {
    const dx=p.x-this.stick.x,dy=p.y-this.stick.y,len=Math.hypot(dx,dy)||1,scale=Math.min(1,34/len);
    this.joystick.set(dx/len*scale,dy/len*scale);this.knob.setPosition(this.stick.x+dx*scale,this.stick.y+dy*scale);
  }
  private makeButton(label:string,index:number,run:()=>void) {
    const c=this.add.container(0,0).setScrollFactor(0).setDepth(92),shape=this.add.rectangle(0,0,90,40,0x243323,.9).setStrokeStyle(2,0xf4f0dc,.8);
    const t=this.add.text(0,0,label,{fontFamily:'Arial',fontSize:10,fontStyle:'bold',color:'#fff',align:'center'}).setOrigin(.5);
    c.add([shape,t]);c.setSize(90,40).setInteractive();c.setData('index',index);
    c.on('pointerdown',(_p:Phaser.Input.Pointer,_x:number,_y:number,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();run();});this.controls.push(c);
  }
  private layoutHud() {
    const w=this.scale.width,h=this.scale.height,portrait=h>w;this.cameras.main.setDeadzone(Math.min(w*.22,260),Math.min(h*.2,140));
    this.prompt?.setPosition(w/2,portrait?76:54).setFontSize(portrait?10:13);this.toast?.setPosition(w/2,h-(portrait?154:74));
    this.stick?.setPosition(portrait?68:76,h-(portrait?90:74));this.knob?.setPosition(this.stick?.x||76,this.stick?.y||h-74);
    const bw=portrait?Math.min(68,(w-150)/3):90,bh=portrait?36:40,gap=bw+5,right=w-10,row=h-(portrait?43:45);
    const coords:Record<number,[number,number]>={0:[right-gap*2,row],1:[right-gap,row],2:[right,row],3:[right-gap*2,row-(portrait?43:48)],4:[right-gap,row-(portrait?43:48)]};
    this.controls.forEach(c=>{const i=c.getData('index') as number,[x,y]=coords[i];c.setPosition(x-bw/2,y);(c.list[0] as Phaser.GameObjects.Rectangle).setSize(bw,bh);(c.list[1] as Phaser.GameObjects.Text).setFontSize(portrait?8:10);c.setVisible(i<3||(this.powers&&i>=3));});
  }
  private hudArea(x:number,y:number){return y<94||y>this.scale.height-160||(x<145&&y>this.scale.height-150);}
  private fireBeams() {
    if(!this.powers){this.toastMessage('Eye beams unlock after the shift.');return;}this.beam?.destroy();
    const sx=this.player.x+this.facing.x*20,sy=this.player.y-22+this.facing.y*12,ex=sx+this.facing.x*230,ey=sy+this.facing.y*230;
    this.beam=this.add.graphics().setDepth(45);this.beam.lineStyle(13,0xff4b3e,.34).lineBetween(sx,sy,ex,ey);this.beam.lineStyle(5,0xff7b63,.92).lineBetween(sx,sy,ex,ey);this.beam.lineStyle(2,0xfff4d4,1).lineBetween(sx,sy,ex,ey);
    this.time.delayedCall(190,()=>this.beam?.clear());this.toastMessage('Eye beams fired. Visual effect in this prototype.');
  }

  private drawTown() {
    const g=this.add.graphics();g.fillStyle(0x9dc77d,1).fillRect(0,0,WORLD.width,WORLD.height);
    g.fillStyle(0xc8b27c,.38).fillRect(0,0,WORLD.width,150).fillRect(0,WORLD.height-140,WORLD.width,140);
    for(let i=0;i<90;i++)g.fillStyle(i%3?0xb4ce8e:0x729b5a,.4).fillCircle(i*197.3%WORLD.width,i*113.7%WORLD.height,2+i%3);
    g.fillStyle(0xb99b73,1).fillRect(0,560,WORLD.width,112).fillRect(790,0,118,WORLD.height);
    g.fillStyle(0xe1c59a,.9).fillRect(0,610,WORLD.width,4).fillRect(846,0,4,WORLD.height);
    g.fillStyle(0x86b56e,1).fillRoundedRect(280,230,350,220,28);this.acacia(380,340,1.15);this.acacia(535,295,.85);
    this.building(490,720,210,150,0xf3dfbd,0x7c5140,'YOUR HOME');this.building(930,410,250,175,0xe8edf1,0x55799a,'OFFICE');
    this.building(1260,730,250,175,0xffe6b2,0xb97a37,'METSI GROCERY');this.building(720,920,230,170,0xe8d8ee,0x80649a,'COMMUNITY HALL');
    this.building(320,800,140,105,0xf2d9ad,0x9a6849,'HOUSE');this.building(610,690,145,110,0xe8d4a9,0x9a6849,'HOUSE');this.building(1110,930,155,115,0xf0dcb5,0x946749,'HOUSE');
    this.acacia(1520,270,1.4);this.acacia(1600,980,1);this.acacia(210,1020,1.15);
    this.add.text(900,70,'METSI TOWN · BOTSWANA-INSPIRED FICTIONAL WORLD',{fontFamily:'Arial',fontSize:22,fontStyle:'bold',color:'#fff7dc',stroke:'#6d7044',strokeThickness:6}).setOrigin(.5).setDepth(12);
  }
  private building(x:number,y:number,w:number,h:number,wall:number,roof:number,name:string) {
    const g=this.add.graphics().setDepth(5);g.fillStyle(0x4c543c,.2).fillEllipse(x,y+h*.48,w*1.22,32);
    g.fillStyle(wall,1).fillRoundedRect(x-w/2,y-h/2,w,h,12);g.fillStyle(roof,1).fillRoundedRect(x-w/2-7,y-h/2-14,w+14,38,9);
    g.fillStyle(0xa6d7e6,.9).fillRoundedRect(x-w/2+18,y-4,34,38,5).fillRoundedRect(x+w/2-52,y-4,34,38,5);
    g.fillStyle(0x3b4c55,1).fillRoundedRect(x-19,y+h/2-56,38,56,5);g.fillStyle(0xf4f0dc,.96).fillRoundedRect(x-w/2+10,y-h/2+44,w-20,28,5);
    this.add.text(x,y-h/2+58,name,{fontFamily:'Arial',fontSize:Math.max(10,Math.min(14,w*.06)),fontStyle:'bold',color:'#2d3428',align:'center'}).setOrigin(.5).setDepth(8);
  }
  private acacia(x:number,y:number,s:number) {
    const g=this.add.graphics().setDepth(3);g.fillStyle(0x806447,1).fillRoundedRect(x-8*s,y+8*s,16*s,58*s,5);
    g.fillStyle(0x537a45,1).fillEllipse(x,y,100*s,34*s);g.fillStyle(0x6e9655,1).fillEllipse(x-24*s,y-9*s,54*s,28*s);g.fillStyle(0x426b3b,1).fillEllipse(x+27*s,y+3*s,54*s,25*s);
  }
  private makePlayer(x:number,y:number) {
    const c=this.add.container(x,y),shadow=this.add.ellipse(0,28,36,13,0x3b4d2e,.3),g=this.add.graphics();
    // Cute stylized chibi: oversized head, rounded form, bright expressive eyes.
    g.fillStyle(0x27372d,1).fillRoundedRect(-13,12,11,21,5).fillRoundedRect(2,12,11,21,5);
    g.fillStyle(0x4d6c8a,1).fillRoundedRect(-16,-3,32,25,9).fillStyle(0x6f94b5,1).fillRoundedRect(-11,0,22,17,5);
    g.fillStyle(0xc98b5e,1).fillRoundedRect(-20,1,8,18,4).fillRoundedRect(12,1,8,18,4).fillEllipse(0,-24,42,43);
    g.fillStyle(0x493326,1).fillEllipse(0,-39,43,19).fillEllipse(-16,-31,13,20).fillEllipse(16,-31,13,20);
    g.fillStyle(0xfff6e6,1).fillEllipse(-8,-24,10,13).fillEllipse(8,-24,10,13);g.fillStyle(0x25372f,1).fillCircle(-7,-23,4).fillCircle(7,-23,4);
    g.fillStyle(0xffffff,1).fillCircle(-8,-25,1.5).fillCircle(6,-25,1.5);g.fillStyle(0x7f4639,1).fillEllipse(0,-15,8,4);
    g.fillStyle(0xf4f0dc,1).fillRoundedRect(-15,31,14,7,3).fillRoundedRect(1,31,14,7,3);c.add([shadow,g]);return c;
  }

  private open(title:string,copy:string,choices:Array<{label:string;run:()=>void}>) {
    this.close();const w=Math.min(this.scale.width*.88,560),h=Math.min(this.scale.height*.72,390),c=this.add.container(this.scale.width/2,this.scale.height/2).setScrollFactor(0).setDepth(120);
    const veil=this.add.rectangle(0,0,this.scale.width,this.scale.height,0x152014,.58).setInteractive(),card=this.add.rectangle(0,0,w,h,0xf7f2df,.98).setStrokeStyle(3,0x526b42,1);
    const head=this.add.text(0,-h/2+24,title,{fontFamily:'Arial',fontSize:Math.max(15,Math.min(21,w*.044)),fontStyle:'bold',color:'#253322',align:'center',wordWrap:{width:w-32}}).setOrigin(.5,0);
    const body=this.add.text(0,-h/2+66,copy,{fontFamily:'Arial',fontSize:Math.max(12,Math.min(15,w*.03)),color:'#3f4b36',align:'center',wordWrap:{width:w-36},lineSpacing:4}).setOrigin(.5,0);c.add([veil,card,head,body]);
    const bh=38,bottom=h/2-32,start=bottom-(choices.length-1)*(bh+8);
    choices.forEach((choice,i)=>{const y=start+i*(bh+8),shape=this.add.rectangle(0,y,w-40,bh,0x4f7046,1).setStrokeStyle(1,0x263c25,1),label=this.add.text(0,y,choice.label,{fontFamily:'Arial',fontSize:11,fontStyle:'bold',color:'#fff',align:'center',wordWrap:{width:w-56}}).setOrigin(.5);
      shape.setInteractive().on('pointerdown',(_p:Phaser.Input.Pointer,_x:number,_y:number,e:Phaser.Types.Input.EventData)=>{e.stopPropagation();choice.run();});c.add([shape,label]);});this.panel=c;
  }
  private close(){this.panel?.destroy(true);this.panel=undefined;}
  private toastMessage(text:string){this.toast?.setText(text).setAlpha(1);if(this.toast){this.tweens.killTweensOf(this.toast);this.tweens.add({targets:this.toast,alpha:.25,delay:3500,duration:900});}}
  private record(title:string,detail:string){this.history.push({day:this.day,title,detail});if(this.history.length>80)this.history=this.history.slice(-80);this.save();}
  private updateHud(){
    this.hud.setText('METSI TOWN · DAY '+this.day+'\nBWP '+this.money+' · FOOD '+this.food+'\nNUTRITION '+Math.round(this.nutrition)+'% · '+(this.powers?(this.flying?'FLYING':'POWERS READY'):'PHONE · JOB LEAD'));
    const targets=[['OFFICE',930,410],['GROCERY',1260,730],['HOME',490,720],['COMMUNITY',720,920]] as Array<[string,number,number]>;
    const n=targets.find(t=>Phaser.Math.Distance.Between(this.player.x,this.player.y,t[1],t[2])<110);
    this.prompt.setText(n?n[0]+' · TAP ACTION / PRESS E':this.powers?'WASD / ARROWS · FLIGHT · EYE BEAMS':'WASD / ARROWS · MOVE · SHIFT RUN · E INTERACT');
  }
  private save(){try{localStorage.setItem(SAVE,JSON.stringify({money:this.money,food:this.food,nutrition:this.nutrition,day:this.day,elapsed:this.elapsed,population:this.population,development:this.development,shiftDone:this.shiftDone,powers:this.powers,flying:this.flying,starvingMinutes:this.starvingMinutes,dead:this.dead,history:this.history.slice(-80),populationModel:this.populationModel}));}catch{/* optional local save */}}
  private restore(){try{const s=JSON.parse(localStorage.getItem(SAVE)||'{}');this.money=Phaser.Math.Clamp(Number(s.money)||120,0,1e7);this.food=Phaser.Math.Clamp(Number(s.food)||0,0,1000);this.nutrition=Phaser.Math.Clamp(Number(s.nutrition)||100,0,100);this.day=Phaser.Math.Clamp(Number(s.day)||1,1,1e5);this.elapsed=Phaser.Math.Clamp(Number(s.elapsed)||0,0,1e8);this.population=Phaser.Math.Clamp(Number(s.population)||840,1,1e6);this.development=Phaser.Math.Clamp(Number(s.development)||0,0,1e5);this.shiftDone=Boolean(s.shiftDone);this.powers=Boolean(s.powers);this.flying=Boolean(s.flying)&&this.powers;this.starvingMinutes=Phaser.Math.Clamp(Number(s.starvingMinutes)||0,0,100000);this.dead=Boolean(s.dead);this.history=Array.isArray(s.history)?s.history.slice(-80):[];this.populationModel=restorePopulationState(s.populationModel,{haven:60,ship:0,colonies:{}},this.elapsed);}catch{/* bad save ignored */}}
}