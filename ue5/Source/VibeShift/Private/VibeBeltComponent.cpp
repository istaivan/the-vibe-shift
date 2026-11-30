#include "VibeBeltComponent.h"
#include "VibeKernel.h"

UVibeBeltComponent::UVibeBeltComponent()
{
	PrimaryComponentTick.bCanEverTick = false;
}

void UVibeBeltComponent::BeginPlay()
{
	Super::BeginPlay();
	ResetBelt();
}

void UVibeBeltComponent::ResetBelt()
{
	Pos.SetNum(MaxShards);
	TypeCode.SetNum(MaxShards);
	ModCode.SetNum(MaxShards);
	Alive.SetNum(MaxShards);
	for (int32 i = 0; i < MaxShards; ++i) Alive[i] = 0;
	AliveCount = 0;
	SpeedMult = 1.f;
}

void UVibeBeltComponent::ApplyYugaSpeedMult(float Mult)
{
	SpeedMult = FMath::Max(0.25f, Mult);
}

int32 UVibeBeltComponent::SpawnShard(int32 TypeCodeIn, int32 ModCodeIn, float X)
{
	for (int32 i = 0; i < MaxShards; ++i)
	{
		if (!Alive[i])
		{
			Alive[i] = 1;
			Pos[i] = FVector(X, 0.f, CatchZStart - 200.f);
			TypeCode[i] = TypeCodeIn;
			ModCode[i] = ModCodeIn;
			++AliveCount;
			return i;
		}
	}
	return INDEX_NONE;
}

void UVibeBeltComponent::TickBelt(float DeltaTime, float PaddleX, float CatchHalfWidth, int32& OutCaught, int32& OutMissed)
{
	OutCaught = 0;
	OutMissed = 0;
	const float Step = BeltSpeed * SpeedMult * DeltaTime;
	for (int32 i = 0; i < MaxShards; ++i)
	{
		if (!Alive[i]) continue;
		Pos[i].Z += Step;
		if (Pos[i].Z >= CatchZStart && Pos[i].Z <= CatchZEnd)
		{
			if (FMath::Abs(Pos[i].X - PaddleX) <= CatchHalfWidth)
			{
				Alive[i] = 0;
				--AliveCount;
				++OutCaught;
				continue;
			}
		}
		if (Pos[i].Z > CatchZEnd)
		{
			Alive[i] = 0;
			--AliveCount;
			++OutMissed;
		}
	}
}
