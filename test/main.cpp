#include <SDL2/SDL.h>
#include <SDL2/SDL_mixer.h>
#include <GL/glut.h>
#include <cmath>


void drawCircle(float cx, float cy, float r, int segments, bool filled)
{
    if (filled)
        glBegin(GL_POLYGON);
    else
        glBegin(GL_LINE_LOOP);

    for (int i = 0; i < segments; i++)
    {
        float theta = 2.0f * 3.1416f * float(i) / float(segments);
        float x = r * cosf(theta);
        float y = r * sinf(theta);
        glVertex2f(x + cx, y + cy);
    }
    glEnd();
}

void display()
{
    glClear(GL_COLOR_BUFFER_BIT);

    glLineWidth(4);

    // ================= BODY =================
    glColor3f(1, 1, 1); // white fill
    drawCircle(0, -0.1, 0.45, 100, true);

    glColor3f(0, 0, 0); // black outline
    drawCircle(0, -0.1, 0.45, 100, false);

    // ================= NECK =================
    glBegin(GL_POLYGON);
        glColor3f(1,1,1);
        glVertex2f(-0.05, 0.2);
        glVertex2f(0.15, 0.2);
        glVertex2f(0.15, 0.65);
        glVertex2f(-0.05, 0.5);
    glEnd();

    glColor3f(0,0,0);
    glBegin(GL_LINE_LOOP);
        glVertex2f(-0.05, 0.2);
        glVertex2f(0.15, 0.2);
        glVertex2f(0.15, 0.65);
        glVertex2f(-0.05, 0.5);
    glEnd();

    // ================= HEAD =================
    glColor3f(1,1,1);
    drawCircle(0.05, 0.75, 0.18, 100, true);

    glColor3f(0,0,0);
    drawCircle(0.05, 0.75, 0.18, 100, false);

    // ================= EYE =================
    glColor3f(1,1,1);
    drawCircle(0.12, 0.80, 0.06, 50, true);

    glColor3f(0,0,0);
    drawCircle(0.12, 0.80, 0.06, 50, false);

    drawCircle(0.12, 0.80, 0.02, 50, true);

    // ================= BEAK =================
    glColor3f(1.0, 0.85, 0.0); // yellow
    glBegin(GL_TRIANGLES);
        glVertex2f(0.20, 0.75);
        glVertex2f(0.35, 0.80);
        glVertex2f(0.20, 0.85);
    glEnd();

    glColor3f(0,0,0);
    glBegin(GL_LINE_LOOP);
        glVertex2f(0.20, 0.75);
        glVertex2f(0.35, 0.80);
        glVertex2f(0.20, 0.85);
    glEnd();

    // ================= COMB =================
    glColor3f(1,0,0);
    glBegin(GL_POLYGON);
        glVertex2f(-0.05, 0.90);
        glVertex2f(0.05, 1.0);
        glVertex2f(0.15, 0.95);
        glVertex2f(0.10, 0.88);
    glEnd();

    glColor3f(0,0,0);
    glBegin(GL_LINE_LOOP);
        glVertex2f(-0.05, 0.90);
        glVertex2f(0.05, 1.0);
        glVertex2f(0.15, 0.95);
        glVertex2f(0.10, 0.88);
    glEnd();

    // ================= WATTLE =================
    glColor3f(1,0,0);
    drawCircle(0.10, 0.65, 0.05, 50, true);

    glColor3f(0,0,0);
    drawCircle(0.10, 0.65, 0.05, 50, false);

    // ================= WING =================
    glColor3f(1,1,1);
    glBegin(GL_POLYGON);
        glVertex2f(-0.2, -0.1);
        glVertex2f(0.15, -0.05);
        glVertex2f(0.1, -0.3);
        glVertex2f(-0.2, -0.25);
    glEnd();

    glColor3f(0,0,0);
    glBegin(GL_LINE_LOOP);
        glVertex2f(-0.2, -0.1);
        glVertex2f(0.15, -0.05);
        glVertex2f(0.1, -0.3);
        glVertex2f(-0.2, -0.25);
    glEnd();

    // ================= TAIL =================
    glColor3f(1,1,1);
    glBegin(GL_POLYGON);
        glVertex2f(-0.4, 0.0);
        glVertex2f(-0.55, 0.2);
        glVertex2f(-0.4, 0.25);
    glEnd();

    glColor3f(0,0,0);
    glBegin(GL_LINE_LOOP);
        glVertex2f(-0.4, 0.0);
        glVertex2f(-0.55, 0.2);
        glVertex2f(-0.4, 0.25);
    glEnd();

    // ================= LEGS =================
    glColor3f(0,0,0);
    glBegin(GL_LINES);
        glVertex2f(-0.1, -0.55);
        glVertex2f(-0.1, -0.8);

        glVertex2f(0.1, -0.55);
        glVertex2f(0.1, -0.8);
    glEnd();

    // Feet
    glBegin(GL_LINES);
        glVertex2f(-0.15, -0.8);
        glVertex2f(-0.05, -0.8);

        glVertex2f(0.05, -0.8);
        glVertex2f(0.15, -0.8);
    glEnd();

    // Ground line
    glBegin(GL_LINES);
        glVertex2f(-1.0, -0.85);
        glVertex2f(1.0, -0.85);
    glEnd();

    glFlush();
}

void init()
{
    glClearColor(0.95, 0.95, 0.95, 1);
    glMatrixMode(GL_PROJECTION);
    gluOrtho2D(-1, 1, -1, 1);
}

int main(int argc, char** argv)
{


    glutInit(&argc, argv);
    glutInitWindowSize(600, 800);
    glutCreateWindow("Chicken - GLUT Drawing");
    init();
    glutDisplayFunc(display);
    SDL_Init(SDL_INIT_AUDIO);
    Mix_OpenAudio(44100, MIX_DEFAULT_FORMAT, 2, 2048);

    Mix_Music* music = Mix_LoadMUS("sounds/home.mp3");
    Mix_PlayMusic(music, 1);


    glutMainLoop();
    SDL_Delay(5000);
    return 0;
}
