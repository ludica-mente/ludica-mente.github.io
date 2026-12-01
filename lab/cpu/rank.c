#include "weights.h"
extern double exp(double);
static float sigmoid(float x){return 1.0f/(1.0f+(float)exp(-x));}
float score(float a,float b,float c,float d){
 float x[4]={a,b,c,d};float y=A;
 for(int j=0;j<4;j++){float h=B[j];for(int k=0;k<4;k++)h+=W[j][k]*x[k];y+=V[j]*sigmoid(h);}
 return sigmoid(y);
}
